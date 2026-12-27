# Chore checker (Home Screen version)

A family chore chart with points, achievements and a scoreboard. It counts sit-ups, push-ups and jumping jacks with the camera, and times music practice with the microphone.

- Plain HTML, CSS and JavaScript. There is nothing to install or build.
- Everything stays on the device: names, results, photos, video and sound. Nothing is sent anywhere, and the page's own security policy blocks it from contacting other sites.
- Points turn into a dollar balance. Payouts are only a record that a parent keeps behind a PIN: no money moves through the page.
- Photos of chores wait on the device for a parent to look at, and are deleted once the parent decides.

Motion and sound recognition: [MediaPipe](https://github.com/google-ai-edge/mediapipe), with the Pose Landmarker and YAMNet models (Google, Apache-2.0). Fonts: Fredoka and Nunito Sans (SIL Open Font License).
