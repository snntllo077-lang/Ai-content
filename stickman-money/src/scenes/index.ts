import React from 'react';
import { SceneT } from '../lib/anim';
import { ColdOpen, Before, Relationships } from './A';
import { Rise, Upgrade, Psychology } from './B';
import { Priorities, Suspicion, Mia } from './C';
import { Consequences, Turning, Message } from './D';

export const SCENES: Record<string, React.FC<{ sc: SceneT }>> = {
  cold_open: ColdOpen, before: Before, relationships: Relationships,
  rise: Rise, upgrade: Upgrade, psychology: Psychology, priorities: Priorities,
  suspicion: Suspicion, mia: Mia, consequences: Consequences, turning: Turning, message: Message,
};
