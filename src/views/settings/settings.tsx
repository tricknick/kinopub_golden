import React, { useCallback, useMemo, useState } from 'react';
import CheckboxItem from '@enact/moonstone/CheckboxItem';
import ExpandableList from '@enact/moonstone/ExpandableList';
import filter from 'lodash/filter';
import findIndex from 'lodash/findIndex';
import map from 'lodash/map';
import styled from 'styled-components';

import { Bool, DeviceSettingBoolean, DeviceSettingList, DeviceSettingsParams } from '../../api';
import Button from '../../components/button';
import Text from '../../components/text';
import useApi from '../../hooks/useApi';
import useApiMutation from '../../hooks/useApiMutation';
import MainLayout from '../../layouts/main';
import storage from '../../storage';

const Content = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`;

const Settings = styled.div`
  display: flex;
  flex-wrap: wrap;
  padding-bottom: 2rem;
`;

const Setting = styled.div`
  flex-basis: 50%;
  box-sizing: border-box;
  padding-right: 1rem;
`;

const User = styled.div`
  display: flex;
  align-items: center;

  ${Text} {
    padding-right: 2rem;
  }
`;

const SettingBool: React.FC<{ setting: DeviceSettingBoolean; onToggle?: Function }> = ({ setting, onToggle }) => {
  return (
    <CheckboxItem defaultSelected={setting.value === Bool.True} onToggle={onToggle}>
      {setting.label}
    </CheckboxItem>
  );
};

const SettingList: React.FC<{ setting: DeviceSettingList; onSelect?: Function }> = ({ setting, onSelect }) => {
  return (
    <ExpandableList
      // @ts-expect-error
      defaultSelected={findIndex(setting.value, (value) => value.selected === Bool.True)}
      title={setting.label}
      select="radio"
      onSelect={onSelect}
      closeOnSelect
    >
      {map(setting.value, (value) => `${value.label} ${value.description ? `(${value.description})` : ''}`) as string[]}
    </ExpandableList>
  );
};

const BUFFER_OPTIONS = [
  { label: '30 sec (default)', value: 30 },
  { label: '60 sec', value: 60 },
  { label: '120 sec', value: 120 },
];

const AUDIO_LANG_OPTIONS = [
  { label: 'No preference (first track)', value: null },
  { label: 'Russian (ru)', value: 'ru' },
  { label: 'English (en)', value: 'en' },
  { label: 'Ukrainian (uk)', value: 'uk' },
  { label: 'German (de)', value: 'de' },
  { label: 'French (fr)', value: 'fr' },
  { label: 'Spanish (es)', value: 'es' },
  { label: 'Italian (it)', value: 'it' },
  { label: 'Japanese (ja)', value: 'ja' },
  { label: 'Korean (ko)', value: 'ko' },
  { label: 'Chinese (zh)', value: 'zh' },
];

const SUBTITLE_LANG_OPTIONS = [
  { label: 'Off', value: null },
  { label: 'Russian (ru)', value: 'ru' },
  { label: 'English (en)', value: 'en' },
  { label: 'Ukrainian (uk)', value: 'uk' },
  { label: 'German (de)', value: 'de' },
  { label: 'French (fr)', value: 'fr' },
  { label: 'Spanish (es)', value: 'es' },
  { label: 'Italian (it)', value: 'it' },
  { label: 'Japanese (ja)', value: 'ja' },
  { label: 'Korean (ko)', value: 'ko' },
  { label: 'Chinese (zh)', value: 'zh' },
];

type Props = {};

const SettingsView: React.FC<Props> = () => {
  const { data } = useApi('user');
  const { data: deviceInfo } = useApi('deviceInfo');
  const { saveDeviceSettingsAsync } = useApiMutation('saveDeviceSettings');
  const { deactivate } = useApiMutation('deactivate');
  const [newSettings, setNewSettings] = useState<DeviceSettingsParams>({});
  const currentBufferIndex = findIndex(BUFFER_OPTIONS, (o) => o.value === (storage.getItem<number>('buffer_length') ?? 30));
  const currentAudioLangIndex = Math.max(0, findIndex(AUDIO_LANG_OPTIONS, (o) => o.value === storage.getItem<string>('default_audio_lang')));
  const currentSubtitleLangIndex = Math.max(0, findIndex(SUBTITLE_LANG_OPTIONS, (o) => o.value === storage.getItem<string>('default_subtitle_lang')));

  const handleBufferSelect = useCallback(({ selected }: { selected: number }) => {
    storage.setItem('buffer_length', BUFFER_OPTIONS[selected].value);
  }, []);

  const handleAudioLangSelect = useCallback(({ selected }: { selected: number }) => {
    const value = AUDIO_LANG_OPTIONS[selected].value;
    if (value) {
      storage.setItem('default_audio_lang', value);
    } else {
      storage.removeItem('default_audio_lang');
    }
  }, []);

  const handleSubtitleLangSelect = useCallback(({ selected }: { selected: number }) => {
    const value = SUBTITLE_LANG_OPTIONS[selected].value;
    if (value) {
      storage.setItem('default_subtitle_lang', value);
    } else {
      storage.removeItem('default_subtitle_lang');
    }
  }, []);

  const boolSettings = useMemo(
    () =>
      filter(
        map(deviceInfo?.device.settings, (setting, key) => ({ ...setting, key })),
        (setting) => typeof setting['type'] === 'undefined',
      ) as DeviceSettingBoolean[],
    [deviceInfo?.device.settings],
  );
  const listSettings = useMemo(
    () =>
      filter(
        map(deviceInfo?.device.settings, (setting, key) => ({ ...setting, key })),
        (setting: DeviceSettingBoolean) => setting['type'] === 'list',
      ) as DeviceSettingList[],
    [deviceInfo?.device.settings],
  );

  const handleBoolSettingToggle = useCallback(
    (setting: DeviceSettingBoolean) => async ({ selected }) => {
      setNewSettings({ ...newSettings, [setting['key']]: selected });
    },
    [newSettings],
  );
  const handleListSettingSelect = useCallback(
    (setting: DeviceSettingList) => ({ selected }) => {
      setNewSettings({ ...newSettings, [setting['key']]: setting.value[selected].id });
    },
    [newSettings],
  );

  const handleSaveClick = useCallback(async () => {
    await saveDeviceSettingsAsync([deviceInfo?.device.id, newSettings]);

    window.location.reload();
  }, [newSettings, deviceInfo?.device, saveDeviceSettingsAsync]);
  const handleLogoutClick = useCallback(() => {
    deactivate([]);
  }, [deactivate]);

  return (
    <MainLayout>
      <Text>Device Settings</Text>

      <Content>
        <div>
          <Settings key={`bool-${deviceInfo?.device.updated}`}>
            {map(boolSettings, (setting) => (
              <Setting key={setting['key']}>
                <SettingBool setting={setting} onToggle={handleBoolSettingToggle(setting)} />
              </Setting>
            ))}
          </Settings>
          <Settings key={`list-${deviceInfo?.device.updated}`}>
            {map(listSettings, (setting) => (
              <Setting key={setting['key']}>
                <SettingList setting={setting} onSelect={handleListSettingSelect(setting)} />
              </Setting>
            ))}
          </Settings>
          <Settings>
            <Setting>
              <ExpandableList
                // @ts-expect-error
                defaultSelected={currentBufferIndex >= 0 ? currentBufferIndex : 0}
                title="Playback Buffer (HLS)"
                select="radio"
                onSelect={handleBufferSelect}
                closeOnSelect
              >
                {map(BUFFER_OPTIONS, (o) => o.label) as string[]}
              </ExpandableList>
            </Setting>
            <Setting>
              <ExpandableList
                // @ts-expect-error
                defaultSelected={currentAudioLangIndex}
                title="Default Audio Language"
                select="radio"
                onSelect={handleAudioLangSelect}
                closeOnSelect
              >
                {map(AUDIO_LANG_OPTIONS, (o) => o.label) as string[]}
              </ExpandableList>
            </Setting>
            <Setting>
              <ExpandableList
                // @ts-expect-error
                defaultSelected={currentSubtitleLangIndex}
                title="Default Subtitles"
                select="radio"
                onSelect={handleSubtitleLangSelect}
                closeOnSelect
              >
                {map(SUBTITLE_LANG_OPTIONS, (o) => o.label) as string[]}
              </ExpandableList>
            </Setting>
          </Settings>
        </div>

        <div>
          <Button icon="done" onClick={handleSaveClick}>
            Save
          </Button>
        </div>

        {data?.user && (
          <div>
            <Text>Account</Text>

            <User>
              <Text>
                {data.user.profile.name || data.user.username} ({Math.floor(data.user.subscription.days)} days)
              </Text>

              <Button icon="logout" onClick={handleLogoutClick}>
                Log Out
              </Button>
            </User>
          </div>
        )}
      </Content>
    </MainLayout>
  );
};

export default SettingsView;
