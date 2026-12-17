import SystemSettings from '../models/SystemSettings.js';
import MatrixEntry from '../models/MatrixEntry.js';

export const getOrCreateSettings = async () => {
  let settings = await SystemSettings.findOne({ key: 'core_v6' });
  if (!settings) {
    settings = await SystemSettings.create({ key: 'core_v6' });
  }
  return settings;
};

export const ensureMatrixEntry = async (userId) => {
  let entry = await MatrixEntry.findOne({ userId });
  if (!entry) {
    const lastEntry = await MatrixEntry.findOne().sort('-queuePosition');
    const nextPosition = lastEntry ? lastEntry.queuePosition + 1 : 1;
    entry = await MatrixEntry.create({
      userId,
      queuePosition: nextPosition,
      currentLevel: 1,
      totalReceived: 0
    });
  }
  return entry;
};
