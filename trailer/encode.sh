#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 theme.py
python3 title.py >titles.ass
ffmpeg -hide_banner -loglevel info -y -framerate 30 -i frames/%04d.jpg -i theme.wav -vf "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,eq=saturation=1.055:contrast=1.022,ass=titles.ass,fade=out:st=55.34:d=0.64" -c:v libx264 -preset fast -crf 16 -maxrate 24M -bufsize 36M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -pix_fmt yuv420p -af volume=-1.6dB -c:a aac -b:a 256k -movflags +faststart -metadata title="Aokaze • The Wind Isles" -metadata artist="Aokaze" ../Aokaze-Launch.mp4
ffmpeg -loglevel error -y -i frames/1630.jpg -vf "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,eq=saturation=1.055:contrast=1.022,setpts=PTS+(1630/30)/TB,ass=titles.ass,scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601:in_range=tv:out_range=pc,format=yuvj444p" -frames:v 1 -q:v 1 ../Aokaze-Cover.jpg
