# запись «ускоренного времени»: кадры сцены → mp4. film.py <папка> <приставка> <имя> <кадров/с> <яркость>
import sys,glob,os,subprocess,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from look import dec,agx; from PIL import Image; from concurrent.futures import ProcessPoolExecutor
D,P,N,FPS,K=sys.argv[1:6]; Q=sys.argv[6] if len(sys.argv)>6 else '30'; T=f'/tmp/fr_{N}'; os.makedirs(T,exist_ok=True); O='/home/claude/repo/dist/film/nd-'+N
def go(f): i=os.path.basename(f)[len(P)+1:-4]; Image.fromarray((agx(dec(f)*float(K))*255+.5).astype(np.uint8)).save(f'{T}/{i}.png')
if __name__=='__main__':
    F=sorted(glob.glob(f'{D}/{P}f[0-9]*.png')); print(len(F)); [None for _ in ProcessPoolExecutor(2).map(go,F)]
    V=['-framerate',FPS,'-start_number','0','-i',T+'/%03d.png','-vf','format=yuv420p']; C=['-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
    subprocess.run(['ffmpeg','-y','-v','error',*V,'-c:v','libx264','-profile:v','high','-crf','19' if Q<'25' else '21','-preset','slower',*C,O+'.mp4'],check=True); subprocess.run(['ffmpeg','-y','-v','error',*V,'-c:v','libaom-av1','-crf',Q,'-b:v','0','-cpu-used','5',*C,O+'-av1.mp4'],check=True)
    for x in ('.mp4','-av1.mp4'): subprocess.run(['cp',O+x,'/home/claude/repo/src/film/']); print(O+x,os.path.getsize(O+x)//1024,'KB')
