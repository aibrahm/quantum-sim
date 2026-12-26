// Built from the matching Bagl quantum extension with dune build --profile release js/bagl_js.bc.js. MIT, see LICENSE.
importScripts('./bagl.js');
self.onmessage = ({data}) => {
  try {
    const {ok,value,error,vector} = self.bagl.run(data);
    self.postMessage({ok,value:vector ? JSON.stringify(vector) : value,error});
  } catch (e) {
    self.postMessage({ok:false,error:String(e)});
  }
};
