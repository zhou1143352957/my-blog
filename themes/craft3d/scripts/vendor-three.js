'use strict';

const fs = require('fs');
const path = require('path');

// Publish required Three.js ES modules locally from node_modules/three so the 3D Hero Stage
// loads instantaneously with zero dependency on external CDNs (works offline & in mainland China).
hexo.extend.generator.register('craft3d_vendor_three', function () {
  const threeRoot = path.join(hexo.base_dir, 'node_modules', 'three');
  const files = [
    { out: 'vendor/three/three.module.min.js', src: 'build/three.module.min.js' },
    { out: 'vendor/three/addons/loaders/GLTFLoader.js', src: 'examples/jsm/loaders/GLTFLoader.js' },
    { out: 'vendor/three/addons/utils/BufferGeometryUtils.js', src: 'examples/jsm/utils/BufferGeometryUtils.js' },
    { out: 'vendor/three/addons/libs/meshopt_decoder.module.js', src: 'examples/jsm/libs/meshopt_decoder.module.js' },
    { out: 'vendor/three/addons/environments/RoomEnvironment.js', src: 'examples/jsm/environments/RoomEnvironment.js' }
  ];

  const routes = [];
  for (const f of files) {
    const abs = path.join(threeRoot, f.src);
    if (fs.existsSync(abs)) {
      routes.push({
        path: f.out,
        data: () => fs.createReadStream(abs)
      });
    }
  }
  return routes;
});
