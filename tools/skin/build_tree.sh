# Пересобрать Древо: раскладка → кожа → упаковка → модуль с положениями узлов
set -e; H=$(cd "$(dirname "$0")"; pwd); O=${1:-/tmp/skin}; mkdir -p $O; cd $H
python3 tree_layout.py $O -v; g++ -O3 -march=native -fopenmp skin.cpp -o $O/skin; $O/skin $O/tree.seg $O/tree.bin .007 ${2:-72000}; python3 pack.py $O/tree.bin $O/tree.json $H/../../src/maps/tree-skin.webp; mkdir -p $H/../../dist/maps; cp $H/../../src/maps/tree-skin.webp $H/../../dist/maps/
python3 - $O $H <<'P'
import json,sys
d=json.load(open(sys.argv[1]+'/tree.json')); f=lambda v:'['+','.join(str(round(x*1000)) for x in v)+']'
open(sys.argv[2]+'/../../src/modules/230-tree-geo.js','w').write('/* Положения узлов Древа и дорожки концевых ветвей, тысячные доли единицы. Считает tools/skin/tree_layout.py вместе с сеткой maps/tree-skin.webp */\nconst TREE_GEO = { pos:{'+','.join(k+':'+f(v) for k,v in d['pos'].items())+'},\n  tip:{'+','.join(k+':'+f(v) for k,v in d['tip'].items())+'},\n  len:{'+','.join(k+':'+str(v) for k,v in d['len'].items())+'} };\n')
P
