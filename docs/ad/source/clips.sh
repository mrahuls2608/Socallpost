set -e
SRC=../demo/socallpost-demo.mp4
# name start end speed [popup]
clip() { name=$1; ss=$2; to=$3; sp=$4; mkdir -p clips/$name; rm -f clips/$name/*.jpg
  ffmpeg -loglevel error -y -ss $ss -to $to -i $SRC -vf "crop=390:844:1072:118,setpts=PTS/$sp,fps=30,scale=780:1688:flags=lanczos" -q:v 3 clips/$name/%04d.jpg
  if [ "$5" = popup ]; then mkdir -p clips/${name}_pop; rm -f clips/${name}_pop/*.jpg
  ffmpeg -loglevel error -y -ss $ss -to $to -i $SRC -vf "crop=390:844:1502:118,setpts=PTS/$sp,fps=30,scale=780:1688:flags=lanczos" -q:v 3 clips/${name}_pop/%04d.jpg; fi
  echo "$name $(ls clips/$name | wc -l)"; }
clip page 24.0 28.0 2
clip link 49.0 53.2 1.3 popup
clip linked 76.6 78.4 1
clip warn 98.0 101.0 1.5
clip fill 108.0 113.0 2.5
clip posted 114.0 118.6 1.6
clip sched 146.0 151.0 1.5
clip upcoming 158.0 160.6 1.2
clip claudeposts 200.0 203.0 1.2
clip wait 222.0 224.0 1
clip published 235.4 238.4 1.2
clip detail 241.0 243.4 1
