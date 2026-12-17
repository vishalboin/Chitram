import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArenaSeatGeometry,
  computeMobileLayoutState,
} from './mobileViewport';

test('computeMobileLayoutState stays standard on desktop and full-height mobile', () => {
  const desktop = computeMobileLayoutState(
    { width: 1440, height: 900, offsetTop: 0, layoutHeight: 900, isTouchDevice: false },
    true
  );
  assert.equal(desktop.isMobileWidth, false);
  assert.equal(desktop.keyboardOpen, false);
  assert.equal(desktop.isKeyboardCompact, false);

  const mobileFull = computeMobileLayoutState(
    { width: 390, height: 844, offsetTop: 0, layoutHeight: 844, isTouchDevice: true },
    false
  );
  assert.equal(mobileFull.isMobileWidth, true);
  assert.equal(mobileFull.keyboardOpen, false);
  assert.equal(mobileFull.isKeyboardCompact, false);
  assert.equal(mobileFull.visibleHeight, 844);
});

test('computeMobileLayoutState enters keyboard-compact mode when iOS/Android keyboard shrinks viewport or shifts offsetTop', () => {
  // iOS Safari style: layoutHeight stays 844, visualViewport shrinks to 468 & shifts offsetTop by 44
  const iosKeyboard = computeMobileLayoutState(
    { width: 390, height: 468, offsetTop: 44, layoutHeight: 844, isTouchDevice: true },
    true
  );
  assert.equal(iosKeyboard.keyboardOpen, true);
  assert.equal(iosKeyboard.isKeyboardCompact, true);
  assert.equal(iosKeyboard.visibleHeight, 468);
  assert.equal(iosKeyboard.visibleTop, 44);

  // Android resizes-content style: both layoutHeight & visualViewport shrink to 450
  const androidKeyboard = computeMobileLayoutState(
    { width: 390, height: 450, offsetTop: 0, layoutHeight: 450, isTouchDevice: true },
    true
  );
  assert.equal(androidKeyboard.keyboardOpen, true);
  assert.equal(androidKeyboard.isKeyboardCompact, true);
  assert.equal(androidKeyboard.visibleHeight, 450);
});

test('computeArenaSeatGeometry keeps seats in-bounds with safe top/bottom clearance on mobile and desktop', () => {
  const mobile = computeArenaSeatGeometry(390, 520);
  assert.ok(mobile.centerY - mobile.radiusY >= mobile.safePadYTop - 1);
  assert.ok(mobile.centerY + mobile.radiusY <= 520 - mobile.safePadYBottom + 1);
  assert.ok(mobile.centerX - mobile.radiusX >= mobile.safePadX - 1);
  assert.ok(mobile.centerX + mobile.radiusX <= 390 - mobile.safePadX + 1);

  const desktop = computeArenaSeatGeometry(1440, 640);
  assert.equal(desktop.propScale, 1.04);
  assert.ok(desktop.radiusX > mobile.radiusX);
});
