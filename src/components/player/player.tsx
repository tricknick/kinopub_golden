import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import VideoPlayer, { Video, VideoPlayerBase, VideoPlayerBaseProps } from '@enact/moonstone/VideoPlayer';
import Hls from 'hls.js';
import VTTConverter from 'srt-webvtt';
import styled from 'styled-components';

import storage from '../../storage';
import useAsyncEffect from '../../hooks/useAsyncEffect';
import Popup from '../popup';
import Text from '../text';
import Settings, { AudioSetting, SourceSetting, SubtitleSetting } from './settings';

const Wrapper = styled.div`
  video {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
  }
`;

const Title = styled(Text)<{ visible?: boolean }>`
  position: absolute;
  padding: 0 1rem;
  z-index: 1;
  visibility: ${(props) => (props.visible ? 'visible' : 'hidden')};
`;

const matchLang = (trackLang: string, prefLang: string) =>
  trackLang?.toLowerCase().startsWith(prefLang.toLowerCase());

const useCurrentAudio = (audios: AudioSetting[], nodeRef: React.MutableRefObject<HTMLDivElement>) => {
  const defaultLang = storage.getItem<string>('default_audio_lang');
  const defaultAudio = (defaultLang && audios?.find((a) => matchLang(a.lang, defaultLang))) || audios?.[0];
  const [currentAudio, setCurrentAudio] = useState<AudioSetting>(defaultAudio);

  useEffect(() => {
    if (!nodeRef.current) return;
    const videoTag = nodeRef.current.querySelector('video');
    if (!videoTag) return;

    const applyAudioTrack = () => {
      const tracks = videoTag['audioTracks'];
      if (!tracks?.length) return;

      let matched = false;
      for (let i = 0; i < tracks.length; i++) {
        const isMatch = tracks[i].id === currentAudio.id;
        tracks[i].enabled = isMatch;
        if (isMatch) matched = true;
      }

      // Fallback by position if id matching failed (browser ids may differ from API index)
      if (!matched) {
        const idx = parseInt(currentAudio.id, 10) - 1;
        for (let i = 0; i < tracks.length; i++) {
          tracks[i].enabled = i === idx;
        }
      }
    };

    applyAudioTrack();

    const trackList = videoTag['audioTracks'];
    trackList?.addEventListener('addtrack', applyAudioTrack);
    trackList?.addEventListener('change', applyAudioTrack);

    return () => {
      trackList?.removeEventListener('addtrack', applyAudioTrack);
      trackList?.removeEventListener('change', applyAudioTrack);
    };
  }, [currentAudio, nodeRef]);

  return [currentAudio, setCurrentAudio] as const;
};

const useCurrentSource = (sources: SourceSetting[], nodeRef: React.MutableRefObject<HTMLDivElement>) => {
  const [currentSource, setCurrentSource] = useState<SourceSetting>(sources[0]);

  useEffect(() => {
    let hls: Hls;
    let watchdogTimer: ReturnType<typeof setInterval>;
    let videoCleanup: (() => void) | null = null;

    if (nodeRef.current && currentSource.hls) {
      const videoTag = nodeRef.current.querySelector('video');

      if (videoTag) {
        if (Hls.isSupported()) {
          const maxBufferLength = storage.getItem<number>('buffer_length') ?? 30;
          const hlsConfig = { maxBufferLength, maxMaxBufferLength: maxBufferLength * 2 };
          hls = new Hls(hlsConfig);

          // ── helpers ──────────────────────────────────────────────────────────
          const ts = () => {
            const t = videoTag.currentTime;
            const buf = videoTag.buffered;
            let bufAhead = 0;
            for (let i = 0; i < buf.length; i++) {
              if (buf.start(i) <= t && buf.end(i) >= t) {
                bufAhead = buf.end(i) - t;
                break;
              }
            }
            return `t=${t.toFixed(1)}s buf=${bufAhead.toFixed(1)}s`;
          };

          // ── HLS events ───────────────────────────────────────────────────────
          let mediaRecoveryAttempts = 0;

          hls.loadSource(currentSource.hls);
          hls.attachMedia(videoTag);

          hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
            console.log(`[HLS] MANIFEST_PARSED levels=${data['levels']?.length}`);
            videoTag.play();
          });

          hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
            console.log(`[HLS] LEVEL_SWITCHED → level=${data['level']} ${ts()}`);
          });

          hls.on(Hls.Events.FRAG_LOADED, (_e, data) => {
            console.log(`[HLS] FRAG_LOADED sn=${data['frag']?.sn} dur=${data['frag']?.duration?.toFixed(1)}s ${ts()}`);
            mediaRecoveryAttempts = 0;
          });

          hls.on(Hls.Events.FRAG_BUFFERED, (_e, data) => {
            console.log(`[HLS] FRAG_BUFFERED sn=${data['frag']?.sn} ${ts()}`);
          });

          hls.on(Hls.Events.ERROR, (_event, data) => {
            console.warn(
              `[HLS] ERROR fatal=${data.fatal} type=${data.type} details=${data.details}`,
              data.response ? `status=${data.response['code']}` : '',
              ts(),
            );

            if (data.details === 'bufferAppendingError') {
              mediaRecoveryAttempts += 1;
              console.warn(`[HLS] bufferAppendingError → recoverMediaError (attempt ${mediaRecoveryAttempts})`);
              hls.recoverMediaError();
              return;
            }

            if (!data.fatal) return;

            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              console.log('[HLS] → recovery: startLoad');
              hls.startLoad();
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              mediaRecoveryAttempts += 1;
              if (mediaRecoveryAttempts === 1) {
                console.log('[HLS] → recovery: recoverMediaError (attempt 1)');
                hls.recoverMediaError();
              } else if (mediaRecoveryAttempts === 2) {
                console.log('[HLS] → recovery: swapAudioCodec + recoverMediaError (attempt 2)');
                hls.swapAudioCodec();
                hls.recoverMediaError();
              } else {
                console.error('[HLS] → unrecoverable, giving up');
              }
            }
          });

          // ── Video element events ─────────────────────────────────────────────
          const onVideoError = () => {
            const e = videoTag.error;
            console.error(`[VIDEO] error code=${e?.code} msg="${e?.message}" ${ts()}`);
            if (e?.code === 3 && hls) {
              const savedTime = videoTag.currentTime;
              console.warn(`[VIDEO] code=3 → full HLS restart at ${savedTime.toFixed(1)}s`);
              hls.destroy();
              hls = new Hls(hlsConfig);
              hls.loadSource(currentSource.hls);
              hls.attachMedia(videoTag);
              hls.on(Hls.Events.MANIFEST_PARSED, () => {
                videoTag.currentTime = savedTime;
                videoTag.play();
              });
              mediaRecoveryAttempts = 0;
            }
          };
          const onStalled   = () => console.warn(`[VIDEO] stalled ${ts()}`);
          const onWaiting   = () => console.warn(`[VIDEO] waiting ${ts()}`);
          const onSuspend   = () => console.log(`[VIDEO] suspend ${ts()}`);
          const onEmptied   = () => console.warn(`[VIDEO] emptied (src cleared!) ${ts()}`);
          const onAbort     = () => console.warn(`[VIDEO] abort ${ts()}`);
          const onPlaying   = () => console.log(`[VIDEO] playing ${ts()}`);
          const onEnded2    = () => console.log(`[VIDEO] ended ${ts()}`);

          videoTag.addEventListener('error',   onVideoError);
          videoTag.addEventListener('stalled', onStalled);
          videoTag.addEventListener('waiting', onWaiting);
          videoTag.addEventListener('suspend', onSuspend);
          videoTag.addEventListener('emptied', onEmptied);
          videoTag.addEventListener('abort',   onAbort);
          videoTag.addEventListener('playing', onPlaying);
          videoTag.addEventListener('ended',   onEnded2);

          videoCleanup = () => {
            videoTag.removeEventListener('error',   onVideoError);
            videoTag.removeEventListener('stalled', onStalled);
            videoTag.removeEventListener('waiting', onWaiting);
            videoTag.removeEventListener('suspend', onSuspend);
            videoTag.removeEventListener('emptied', onEmptied);
            videoTag.removeEventListener('abort',   onAbort);
            videoTag.removeEventListener('playing', onPlaying);
            videoTag.removeEventListener('ended',   onEnded2);
          };

          // ── Watchdog ─────────────────────────────────────────────────────────
          let lastTime = -1;
          let stallCount = 0;
          let stallRecoveryDone = false;

          watchdogTimer = setInterval(() => {
            if (!videoTag || videoTag.paused || videoTag.ended || !hls) {
              stallCount = 0;
              return;
            }

            const cur = videoTag.currentTime;
            console.log(`[WATCHDOG] ${ts()} paused=${videoTag.paused} readyState=${videoTag.readyState} networkState=${videoTag.networkState}`);

            if (cur === lastTime) {
              stallCount += 1;
              console.warn(`[WATCHDOG] STALL (${stallCount}/3) time frozen at ${cur.toFixed(1)}s`);

              if (stallCount >= 3) {
                stallCount = 0;

                if (!stallRecoveryDone) {
                  stallRecoveryDone = true;
                  console.warn('[WATCHDOG] → recovery: stopLoad + startLoad at', cur.toFixed(1));
                  hls.stopLoad();
                  hls.startLoad(cur);
                } else {
                  stallRecoveryDone = false;
                  console.warn(`[WATCHDOG] → full HLS restart at`, cur.toFixed(1));
                  hls.destroy();
                  hls = new Hls(hlsConfig);
                  hls.loadSource(currentSource.hls);
                  hls.attachMedia(videoTag);
                  hls.on(Hls.Events.MANIFEST_PARSED, () => {
                    videoTag.currentTime = cur;
                    videoTag.play();
                  });
                  mediaRecoveryAttempts = 0;
                }
              }
            } else {
              stallCount = 0;
              stallRecoveryDone = false;
            }

            lastTime = cur;
          }, 5000);
          // ──────────────────────────────────────────────────────────────────

        } else if (videoTag.canPlayType('application/vnd.apple.mpegurl')) {
          videoTag.src = currentSource.hls;
          videoTag.addEventListener('loadedmetadata', () => {
            videoTag.play();
          });
        }
      }
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
      if (watchdogTimer) {
        clearInterval(watchdogTimer);
      }
      if (videoCleanup) {
        videoCleanup();
      }
    };
  }, [currentSource.hls, nodeRef]);

  return [currentSource, setCurrentSource] as const;
};

const useCurrentSubtitle = (subtitles: SubtitleSetting[], nodeRef: React.MutableRefObject<HTMLDivElement>) => {
  const defaultLang = storage.getItem<string>('default_subtitle_lang');
  const defaultSubtitle = (defaultLang && subtitles?.find((s) => matchLang(s.lang, defaultLang))) ?? null;
  const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleSetting>(defaultSubtitle);

  useAsyncEffect(async () => {
    if (nodeRef.current) {
      const videoTag = nodeRef.current.querySelector('video');

      if (videoTag) {
        for (let i = 0, ln = videoTag['textTracks'].length; i < ln; i++) {
          const track = videoTag['textTracks'][i];

          track.mode = 'disabled';
        }

        const trackTags = videoTag.querySelectorAll('track');
        trackTags.forEach((trackTag) => {
          videoTag.removeChild(trackTag);
        });

        if (currentSubtitle) {
          const track = document.createElement('track');

          track.kind = 'captions';
          track.id = currentSubtitle.id;
          track.srclang = currentSubtitle.lang;
          track.label = currentSubtitle.label;

          if (currentSubtitle.src.endsWith('.srt')) {
            const file = await (await fetch(currentSubtitle.src)).blob();
            const converter = new VTTConverter(file);
            track.src = await converter.getURL();
          } else {
            track.src = currentSubtitle.src;
          }

          videoTag.appendChild(track);

          setTimeout(() => {
            for (let i = 0, ln = videoTag['textTracks'].length; i < ln; i++) {
              const track = videoTag['textTracks'][i];

              track.mode = track.id === currentSubtitle.id ? 'showing' : 'disabled';
            }
          }, 500);
        }
      }
    }
  }, [currentSubtitle, nodeRef]);

  return [currentSubtitle, setCurrentSubtitle] as const;
};

const usePopup = (playerRef: React.MutableRefObject<VideoPlayerBase>, hasSettings: boolean) => {
  const [visible, setVisible] = useState(false);

  const handleVisibilityChange = useCallback(
    (newVisible: boolean) => {
      setVisible(newVisible);

      if (playerRef.current && !newVisible) {
        playerRef.current.play();
      }
    },
    [playerRef],
  );

  useEffect(() => {
    const listiner = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp') {
        if (hasSettings) {
          setVisible(true);

          if (playerRef.current) {
            playerRef.current.pause();
          }
        }
      }
    };

    window.addEventListener('keydown', listiner);

    return () => {
      window.removeEventListener('keydown', listiner);
    };
  }, [visible, playerRef, hasSettings]);

  return [visible, handleVisibilityChange] as const;
};

export type PlayerProps = {
  title: string;
  description?: string;
  poster: string;
  audios?: AudioSetting[];
  sources: SourceSetting[];
  subtitles?: SubtitleSetting[];
  onPlay?: () => void;
  onPause?: (currentTime: number) => void;
  onEnded?: (currentTime: number) => void;
} & VideoPlayerBaseProps;

const Player: React.FC<PlayerProps> = ({ title, description, poster, audios, sources, subtitles, onPlay, onPause, onEnded, ...props }) => {
  const playerRef = useRef<VideoPlayerBase>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [titleVisible, setTitleVisible] = useState(true);
  const hasSettings = useMemo(() => sources.length > 1 || audios?.length > 1 || subtitles?.length > 0, [audios, sources, subtitles]);
  const [popupVisible, setPopupVisible] = usePopup(playerRef, hasSettings);

  const [currentAudio, setCurrentAudio] = useCurrentAudio(audios, wrapperRef);
  const [currentSource, setCurrentSource] = useCurrentSource(sources, wrapperRef);
  const [currentSubtitle, setCurrentSubtitle] = useCurrentSubtitle(subtitles, wrapperRef);

  const handlePlay = useCallback(() => {
    setTitleVisible(false);
    setPopupVisible(false);
    onPlay?.();
  }, [onPlay, setPopupVisible]);
  const handlePause = useCallback(
    (e) => {
      setTitleVisible(true);
      onPause?.(e.target.currentTime);
    },
    [onPause],
  );
  const handleEnded = useCallback(
    (e) => {
      onEnded?.(e.target.currentTime);
    },
    [onEnded],
  );

  return (
    <Wrapper ref={wrapperRef}>
      <Title visible={titleVisible}>{title}</Title>
      <Popup visible={popupVisible} onVisibilityChange={setPopupVisible}>
        {hasSettings && (
          <Settings
            audios={audios}
            currentAudio={currentAudio}
            onAudioChange={setCurrentAudio}
            sources={sources}
            currentSource={currentSource}
            onSourceChange={setCurrentSource}
            subtitles={subtitles}
            currentSubtitle={currentSubtitle}
            onSubtitleChange={setCurrentSubtitle}
          />
        )}
      </Popup>

      {
        //@ts-expect-error
        <VideoPlayer {...props} title={description} poster={poster} ref={playerRef}>
          <Video onPlay={handlePlay} onPause={handlePause} onEnded={handleEnded}>
            <source src={currentSource.src} type={currentSource.type} />
          </Video>
        </VideoPlayer>
      }
    </Wrapper>
  );
};

export default Player;
