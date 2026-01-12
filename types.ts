
export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
  };
}

export interface SearchResult {
  text: string;
  sources: { title: string; url: string; type: 'web' | 'maps' }[];
  timestamp: number;
}

export interface MissionData {
  id: string;
  name: string;
  agency: string;
  status: string;
  lastUpdate: string;
  description: string;
}

export enum QueryType {
  MISSION_UPDATE = 'MISSION_UPDATE',
  DEEP_DIVE = 'DEEP_DIVE',
  FACT_CHECK = 'FACT_CHECK'
}
