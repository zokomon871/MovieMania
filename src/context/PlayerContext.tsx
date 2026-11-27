'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { IChannel } from '@/lib/types';
import { useLibrary } from '@/context/LibraryContext';
import { useOfflineChannels } from '@/hooks/useOfflineChannels';
import { VideoPlayer } from '@/components/player/VideoPlayer';

interface PlayerContextValue {
  activeChannel: IChannel | null;
  playlistChannels: IChannel[];
  offlineChannels: string[];
  openChannel: (channel: IChannel, playlist?: IChannel[]) => void;
  setPlaylistChannels: (channels: IChannel[]) => void;
  closePlayer: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [activeChannel, setActiveChannel] = useState<IChannel | null>(null);
  const [playlistChannels, setPlaylistChannels] = useState<IChannel[]>([]);
  const { isFavorite, toggleFavorite } = useLibrary();
  const { offlineChannels, markOffline, markOnline } = useOfflineChannels();

  const openChannel = useCallback((channel: IChannel, playlist?: IChannel[]) => {
    if (playlist) {
      setPlaylistChannels(playlist);
    }
    setActiveChannel(channel);
  }, []);

  const closePlayer = useCallback(() => {
    setActiveChannel(null);
  }, []);

  const handleToggleChannelFavorite = useCallback(
    (idOrChannel: string, e: React.MouseEvent) => {
      if (activeChannel && activeChannel.id === idOrChannel) {
        toggleFavorite(
          {
            id: activeChannel.id,
            type: 'channel',
            title: activeChannel.name,
            poster: activeChannel.logo,
            category: activeChannel.categories?.[0] || 'General',
            country: activeChannel.country,
            streams: activeChannel.streams,
          },
          e
        );
      } else {
        toggleFavorite(idOrChannel, e);
      }
    },
    [activeChannel, toggleFavorite]
  );

  const value = useMemo<PlayerContextValue>(
    () => ({
      activeChannel,
      playlistChannels,
      offlineChannels,
      openChannel,
      setPlaylistChannels,
      closePlayer,
    }),
    [activeChannel, playlistChannels, offlineChannels, openChannel, closePlayer]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <VideoPlayer
        channel={activeChannel}
        onClose={closePlayer}
        isFavorite={activeChannel ? isFavorite(activeChannel.id) : false}
        onToggleFavorite={handleToggleChannelFavorite}
        playlistChannels={playlistChannels}
        onSelectChannel={setActiveChannel}
        onChannelOffline={markOffline}
        onChannelOnline={markOnline}
      />
    </PlayerContext.Provider>
  );
}

export function useGlobalPlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('useGlobalPlayer must be used within PlayerProvider');
  }
  return ctx;
}
