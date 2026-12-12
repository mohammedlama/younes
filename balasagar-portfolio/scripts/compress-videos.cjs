const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

if (!ffmpegPath) {
  throw new Error('ffmpeg-static did not provide a binary path.');
}

const rootDir = path.resolve(__dirname, '..');
const targetDirs = [path.join(rootDir, 'vedios'), path.join(rootDir, 'assets')];
const maxWidth = 720;

const runFfmpeg = (args) => {
  const result = spawnSync(ffmpegPath, args, { stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed with exit code ${result.status}`);
  }
};

const encodeMp4 = (inputPath, outputPath) => {
  const tempPath = `${outputPath}.tmp.mp4`;
  runFfmpeg([
    '-y',
    '-i', inputPath,
    '-vf', `scale='min(${maxWidth},iw)':-2:flags=lanczos`,
    '-c:v', 'libx264',
    '-crf', '28',
    '-preset', 'slow',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-an',
    '-sn',
    '-dn',
    tempPath,
  ]);

  fs.renameSync(tempPath, outputPath);
};

const encodeWebm = (inputPath, outputPath) => {
  runFfmpeg([
    '-y',
    '-i', inputPath,
    '-vf', `scale='min(${maxWidth},iw)':-2:flags=lanczos`,
    '-c:v', 'libvpx-vp9',
    '-crf', '34',
    '-b:v', '0',
    '-row-mt', '1',
    '-cpu-used', '4',
    '-an',
    '-sn',
    '-dn',
    outputPath,
  ]);
};

for (const targetDir of targetDirs) {
  if (!fs.existsSync(targetDir)) {
    continue;
  }

  const inputFiles = fs.readdirSync(targetDir).filter((fileName) => fileName.toLowerCase().endsWith('.mp4'));

  for (const fileName of inputFiles) {
    const inputPath = path.join(targetDir, fileName);
    const parsed = path.parse(fileName);
    const outputMp4Path = path.join(targetDir, `${parsed.name}.mp4`);
    const outputWebmPath = path.join(targetDir, `${parsed.name}.webm`);

    console.log(`Compressing ${path.relative(rootDir, inputPath)}`);
    encodeMp4(inputPath, outputMp4Path);
    encodeWebm(inputPath, outputWebmPath);
  }
}

console.log('Video compression complete.');
