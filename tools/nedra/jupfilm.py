# кадры пролёта → film/storm.mp4 и storm-av1.mp4 (зеркально, e = sqrt(x/(1+x)))
import numpy as np,cv2,subprocess,sys,glob
F=sorted(glob.glob('fly/*.npy')); O=sys.argv[1]; H,W=np.load(F[0]).shape[:2]; H-=H%2; rng=np.random.default_rng(2)
def pipe(a,n): return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart']+a+[f'{O}/{n}'],stdin=subprocess.PIPE)
P=[pipe(['-c:v','libx264','-preset','slow','-crf','23','-profile:v','high'],'storm.mp4'),pipe(['-c:v','libsvtav1','-preset','5','-crf','27','-g','120'],'storm-av1.mp4')]
for i,f in enumerate(F):
    c=np.maximum(np.load(f).astype(np.float32),0)[:H,::-1].copy(); m=np.stack([cv2.medianBlur(c[...,k].copy(),3) for k in range(3)],-1); l,lm=c.max(-1),m.max(-1); w=np.clip((np.abs(l-lm)/(lm+.01)-.12)/.25,0,1)[...,None]; c=c*(1-w)+m*w
    e=np.sqrt(c/(1+c)); y=np.clip(e*255+rng.random((H,W,1))-.5,0,255).round().astype(np.uint8).tobytes()
    for p in P: p.stdin.write(y)
for p in P: p.stdin.close(); p.wait()
