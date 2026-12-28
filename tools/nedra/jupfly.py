# Полёт в «Сердце бури»: камера последнего участка. Километры, z = 0 на уровне 1 бар; последний кадр — ровно главный вид панорамы (азимут .82 рад, наклон вверх .085)
import numpy as np, math
N=250; FPS=30; TH,TV=1.12,.62           # половины поля зрения (тангенсы): по ширине и по высоте
AZ,PT=.82,.085
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def cam(q):
    s=(1-q)**2.9; a=AZ-.62*s; Z=800*(1-q)**3.6; B=1080*(1-q)**3.45
    E=np.array([-math.sin(a)*B,-math.cos(a)*B,Z]); az=AZ-.40*s; p=PT-(1.0+PT)*ss(0,1,(Z/800)**.40)
    f=np.array([math.sin(az)*math.cos(p),math.cos(az)*math.cos(p),math.sin(p)]); r=np.array([math.cos(az),-math.sin(az),0.]); u=np.cross(r,f); k=.07*math.sin(math.pi*min(1,q*1.15))      # лёгкий крен
    r2=r*math.cos(k)+u*math.sin(k); u2=u*math.cos(k)-r*math.sin(k); return E,np.array([f,r2,u2,[TH,TV,0]])
