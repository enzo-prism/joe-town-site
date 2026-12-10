import subprocess, sys
import os
M=os.environ.get('MASTERS','masters')+'/'
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../audio/')
segs=[
 ('hero-farm-wide',0.0,4.2,[('title.png',0.25,3.9)]),
 ('era-6',1.0,2.7,[('cap-farm.png',0.25,2.45)]),
 ('era-7',1.0,2.7,[('cap-city.png',0.25,2.45)]),
 ('era-9',1.0,2.7,[('cap-orbit.png',0.25,2.45)]),
 ('crew',1.0,3.0,[('cap-crew.png',0.25,2.75)]),
 ('tram',2.0,2.7,[('cap-tram.png',0.25,2.45)]),
 ('raid14s',0.0,11.2,[('cap-raid1.png',0.3,3.4),('cap-raid2.png',3.9,10.8)]),
 ('pond',1.0,3.0,[('cap-pond.png',0.25,2.75)]),
 ('shuttle',1.0,2.9,[('cap-shuttle.png',0.25,2.65)]),
]
END=4.6; XF=0.4
inputs=[]; fc=[]; n=0
def inp(args):
    global n; inputs.extend(args); n+=1; return n-1
labels=[]
for k,(src,ss,d,ovs) in enumerate(segs):
    vi=inp(['-ss',str(ss),'-t',str(d),'-i',M+src+'.master.mp4'])
    cur=f'v{k}'
    fc.append(f'[{vi}:v]fps=30,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[{cur}]')
    for j,(png,a,b) in enumerate(ovs):
        oi=inp(['-loop','1','-t',str(d),'-i',png])
        fc.append(f'[{oi}:v]format=rgba,fade=t=in:st={a}:d=0.3:alpha=1,fade=t=out:st={b-0.3}:d=0.3:alpha=1[o{k}_{j}]')
        fc.append(f'[{cur}][o{k}_{j}]overlay=0:0:shortest=1[v{k}_{j}]'); cur=f'v{k}_{j}'
    labels.append((cur,d))
ei=inp(['-loop','1','-t',str(END),'-i','end.png'])
fc.append(f'[{ei}:v]fps=30,scale=1280:720,format=yuv420p,zoompan=z=\'1+0.0006*on\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d=1:s=1280x720:fps=30,setsar=1[vend]')
labels.append(('vend',END))
# xfade chain
cur,total=labels[0][0],labels[0][1]
starts=[0]
for k,(lab,d) in enumerate(labels[1:],1):
    off=total-XF; starts.append(off)
    t='fade' if k not in (7,) else 'fadeblack'
    if k==1: t='wipeleft'
    if k in (2,3): t='slideleft'
    fc.append(f'[{cur}][{lab}]xfade=transition={t}:duration={XF}:offset={off:.3f}[x{k}]'); cur=f'x{k}'; total=off+d
fc.append(f'[{cur}]format=yuv420p[vout]')
raid_t=starts[6]; end_t=starts[-1]
vill=inp(['-i',A+'village-peace-excerpt.m4a']); bat=inp(['-i',A+'battle-theme-excerpt.m4a']); vill2=inp(['-ss','12','-i',A+'village-peace-excerpt.m4a']); fan=inp(['-i',A+'sfx_result_rally.m4a'])
fc.append(f'[{vill}:a]atrim=0:{raid_t+0.6},afade=t=in:d=0.4,afade=t=out:st={raid_t-0.3}:d=0.9,volume=0.85[a1]')
fc.append(f'[{bat}:a]atrim=0:{labels[6][1]+0.4},afade=t=in:d=0.5,afade=t=out:st={labels[6][1]-0.6}:d=1.0,adelay={int((raid_t-0.2)*1000)}|{int((raid_t-0.2)*1000)},volume=0.8[a2]')
rest=total-(raid_t+labels[6][1]-0.6)
fc.append(f'[{vill2}:a]atrim=0:{rest},afade=t=in:d=0.8,afade=t=out:st={rest-1.6}:d=1.6,adelay={int((raid_t+labels[6][1]-0.6)*1000)}|{int((raid_t+labels[6][1]-0.6)*1000)},volume=0.8[a3]')
fc.append(f'[{fan}:a]adelay={int((end_t+0.3)*1000)}|{int((end_t+0.3)*1000)},volume=0.7[a4]')
fc.append(f'[a1][a2][a3][a4]amix=inputs=4:normalize=0:duration=longest,atrim=0:{total},aresample=48000[aout]')
cmd=['ffmpeg','-y','-hide_banner','-loglevel','error']+inputs+['-filter_complex',';'.join(fc),'-map','[vout]','-map','[aout]','-c:v','libx264','-preset','slow','-crf','24','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart','-c:a','aac','-b:a','128k','-t',f'{total:.2f}','trailer-1280.mp4']
print('total',total,'raid',raid_t,'end',end_t)
subprocess.run(cmd,check=True)
