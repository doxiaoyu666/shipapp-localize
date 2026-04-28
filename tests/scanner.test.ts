import { describe, it, expect } from 'vitest';
import { generateKey } from '../src/core/scanner';

describe('generateKey', () => {
  it('generates key from string and file path', () => {
    const key = generateKey('Hello World', '/app/SettingsView.swift');
    expect(key).toBe('settings.hello_world');
  });

  it('strips View/Screen/Controller suffix', () => {
    expect(generateKey('OK', '/a/ProfileScreen.swift')).toBe('profile.ok');
    expect(generateKey('OK', '/a/MainController.swift')).toBe('main.ok');
  });

  it('truncates long strings to 4 words', () => {
    const key = generateKey('This is a very long string', '/a/HomeView.swift');
    expect(key).toBe('home.this_is_a_very');
  });

  it('removes special characters', () => {
    const key = generateKey("Don't stop!", '/a/AlertView.swift');
    expect(key).toBe('alert.dont_stop');
  });
});
