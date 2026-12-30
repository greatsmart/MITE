import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'; import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await MeshoptEncoder.ready; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read('q.glb'); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE}); await io.write(process.argv[2],d);
