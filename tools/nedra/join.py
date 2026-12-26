# кадры пути одной связкой: nd-<сцена>-s<k>.webp (кроме s0) подряд → nd-<сцена>-r.webp. Порядок — как в keys
import os,sys
O='/home/claude/repo/src/maps/'; K={'crust':'-2,-1.5,-1,-0.5,0.5,1,1.5,2,3','core':'-2,-1,1,2'}
for n in sys.argv[1:]:
    b=b''; ks=K.get(n.rstrip('p') if n not in ('p',) else n,'-2,-1,1,2,3').split(',')
    F=[f'{O}nd-{n}-s{k}.webp' for k in ks]
    for f in F:
        d=open(f,'rb').read(); assert d[:4]==b'RIFF' and int.from_bytes(d[4:8],'little')+8==len(d),f; b+=d+(b'\0' if len(d)&1 else b'')
    open(f'{O}nd-{n}-r.webp','wb').write(b); [os.remove(f) for f in F]; print(n,len(ks),len(b)//1024,'KB')
