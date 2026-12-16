/* global jest */
jest.mock('react-native-reanimated', () => require('./test/reanimated-mock'));
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn, ...args) => fn(...args),
  runOnJS: (fn) => fn,
}));
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
);
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: {Success: 'success', Error: 'error', Warning: 'warning'},
}));
