import type { LessonModule } from '../types/pattern';
import { buildNewBunkaBodice } from './_bodiceSteps';

const lesson: LessonModule = {
  id: '2-2',
  paramKeys: ['B', 'BL', 'W'],
  build: buildNewBunkaBodice,
};

export default lesson;
