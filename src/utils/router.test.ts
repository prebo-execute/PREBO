import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, buildRouteUrl, DEFAULT_STORY_ID } from './router';

test('parseRoute correctly parses nested story detail route', () => {
  const result = parseRoute('/stories/story-abc-123', false);
  assert.equal(result.view, 'story');
  assert.equal(result.storyId, 'story-abc-123');
  assert.equal(result.redirect, undefined);
});

test('parseRoute handles trailing slashes for nested story routes', () => {
  const result = parseRoute('/stories/story-abc-123/', false);
  assert.equal(result.view, 'story');
  assert.equal(result.storyId, 'story-abc-123');
});

test('parseRoute correctly parses nested submit-solution route', () => {
  const result = parseRoute('/stories/server-benchmark-456/submit-solution', false);
  assert.equal(result.view, 'submit-solution');
  assert.equal(result.storyId, 'server-benchmark-456');
  assert.equal(result.redirect, undefined);
});

test('parseRoute handles submit-solution with trailing slash', () => {
  const result = parseRoute('/stories/server-benchmark-456/submit-solution/', false);
  assert.equal(result.view, 'submit-solution');
  assert.equal(result.storyId, 'server-benchmark-456');
});

test('parseRoute handles shorthand /submit-solution by redirecting to current story', () => {
  const result = parseRoute('/submit-solution', false, 'my-custom-story-id');
  assert.equal(result.view, 'submit-solution');
  assert.equal(result.storyId, 'my-custom-story-id');
  assert.equal(result.redirect, '/stories/my-custom-story-id/submit-solution');
});

test('parseRoute handles root route: landing for logged-out and redirect for logged-in', () => {
  const loggedOut = parseRoute('/', false);
  assert.equal(loggedOut.view, 'landing');
  assert.equal(loggedOut.redirect, undefined);

  const loggedIn = parseRoute('/', true);
  assert.equal(loggedIn.view, 'dashboard');
  assert.equal(loggedIn.redirect, '/dashboard');
});

test('buildRouteUrl creates correct nested paths for story and submit-solution', () => {
  assert.equal(buildRouteUrl('story', 'story-777'), '/stories/story-777');
  assert.equal(buildRouteUrl('submit-solution', 'story-777'), '/stories/story-777/submit-solution');
  assert.equal(buildRouteUrl('submit-solution', undefined, 'existing-story'), '/stories/existing-story/submit-solution');
  assert.equal(buildRouteUrl('story', undefined, 'existing-story', '#reviews'), '/stories/existing-story#reviews');
});
