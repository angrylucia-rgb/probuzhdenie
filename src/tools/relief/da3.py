import sys,types,torch,numpy as np,time
from PIL import Image
if not hasattr(torch.jit,'script'): torch.jit.script=lambda f=None,**k:(f if f else (lambda g:g))
sys.path.insert(0,'/home/claude/da3/pkg/x')
from safetensors.torch import load_file
from depth_anything_3.model.dinov2.dinov2 import DinoV2
from depth_anything_3.model.dpt import DPT
class N(torch.nn.Module):
    def __init__(s):
        super().__init__(); s.backbone=DinoV2(name='vitl',out_layers=[4,11,17,23],alt_start=-1,qknorm_start=-1,rope_start=-1,cat_token=False); s.head=DPT(dim_in=1024,output_dim=1,features=256,out_channels=[256,512,1024,1024])
def load():
    m=N().eval(); w=load_file('/home/claude/da3/w/model.safetensors'); w={k.replace('model.','',1) if k.startswith('model.') else k:v for k,v in w.items()}; r=m.load_state_dict(w,strict=False); print('нет ключей',len(r.missing_keys),r.missing_keys[:4],'лишних',len(r.unexpected_keys),r.unexpected_keys[:4]); return m
MU=torch.tensor([.485,.456,.406])[:,None,None]; SD=torch.tensor([.229,.224,.225])[:,None,None]
def one(m,rgb,w,h):
    x=torch.from_numpy(np.asarray(Image.fromarray(rgb).resize((w,h),Image.LANCZOS)).copy()).permute(2,0,1).float()/255; x=((x-MU)/SD)[None,None]
    with torch.inference_mode(): f,_=m.backbone(x,cam_token=None,export_feat_layers=[],ref_view_strategy='saddle_balanced'); o=m.head(f,h,w,patch_start_idx=0)
    return o.depth[0,0].float().numpy()
def depth(m,rgb,long=1008):
    H,W=rgb.shape[:2]; s=long/max(H,W); w,h=[max(14,round(v*s/14)*14) for v in (W,H)]
    a=one(m,rgb,w,h); b=one(m,rgb[:,::-1].copy(),w,h)[:,::-1]; k=np.median(a)/np.median(b); return (a+b*k)/2
def comp(im,bg=(118,120,124)): im=im.convert('RGBA'); c=Image.new('RGBA',im.size,(*bg,255)); c.alpha_composite(im); return np.asarray(c.convert('RGB'))
