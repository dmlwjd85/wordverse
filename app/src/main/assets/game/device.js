// Only the bundled top-level document gets a camera bridge. Device messages
// request UI, not player identity, credentials, rewards or account changes.
(() => {
  const channel = window.HunterDevice;
  if (window !== window.top || !channel?.postMessage) return;
  function send(command, args = {}) {
    channel.postMessage(JSON.stringify({ command, ...args }));
  }
  window.BichumDevice = Object.freeze({
    choosePhoto() { send('photo'); },
    portrait(camera, id) { send(camera ? 'selfie' : 'portrait', { id }); },
    openCamera(motion, haptic) { send('camera', { motion: !!motion, haptic: !!haptic }); },
  });
})();
