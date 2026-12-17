import { RealtimeConfig } from '@livedesk/realtime';

export const environment: { readonly realtime: RealtimeConfig } = {
  realtime: { mode: 'server', url: 'ws://localhost:3000/ws' },
};
