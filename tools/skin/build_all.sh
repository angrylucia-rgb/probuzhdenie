# Все цельные формы: Древо, нейроны, сосуды и нервы тканей
set -e; H=$(cd "$(dirname "$0")"; pwd); O=${1:-/tmp/skin}; mkdir -p $O; cd $H; bash build_tree.sh $O
python3 neuron_layout.py $O; python3 tissue_layout.py $O -3.5; $O/skin $O/neuron.seg $O/neuron.bin .0052 84000; $O/skin $O/tissue.seg $O/tissue.bin .009 26000
python3 -c "import json
for n, rm in (('neuron', .22), ('tissue', .1)): p = '$O/' + n + '.json'; d = json.load(open(p)); d['rm'] = rm; json.dump(d, open(p, 'w'), separators=(',', ':'))"
for n in neuron tissue; do python3 pack.py $O/$n.bin $O/$n.json ../../src/maps/$n-skin.webp; cp ../../src/maps/$n-skin.webp ../../dist/maps/; done
