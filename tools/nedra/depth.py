import cv2,numpy as np,onnxruntime as ort,sys
D='/home/claude/nedra/im/'; s=ort.InferenceSession('/home/claude/nedra/dep/da2s.onnx'); im=cv2.imread(D+sys.argv[1]); H,W=im.shape[:2]; g=np.clip((im/255.)**float(sys.argv[3]),0,1)[...,::-1]
def run(x,h):
    w=int(round(h*x.shape[1]/x.shape[0]/14))*14; y=cv2.resize(x,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32); y=((y-np.array([.485,.456,.406]))/np.array([.229,.224,.225])).transpose(2,0,1)[None].astype(np.float32); o=s.run(None,{s.get_inputs()[0].name:y})[0][0]; return o
a=run(g,518); b=(run(g[:,::-1],518)[:,::-1]+a)/2; d=cv2.resize(b,(W//2,H//2),interpolation=cv2.INTER_CUBIC); d=(d-d.min())/(d.max()-d.min()); np.save(D+sys.argv[2]+'.npy',d); cv2.imwrite(D+'d.png',(cv2.resize(d,(1500,643))*255).astype(np.uint8))
