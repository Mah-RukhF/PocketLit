import subprocess, re, time
def dump():
    subprocess.run(["adb","shell","uiautomator","dump","/sdcard/ui.xml"],capture_output=True)
    return subprocess.run(["adb","shell","cat","/sdcard/ui.xml"],capture_output=True,text=True).stdout
done=set()
for step in range(25):
    x=dump()
    for m in re.finditer(r'text="([A-Z0-9]+-\d\d) \(default\)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x):
        qid=m.group(1); x1,y1,x2,y2=map(int,m.groups()[1:])
        if qid in done or not (300<y1<2100): continue
        subprocess.run(["adb","shell","input","tap",str(120),str((y1+y2)//2)])
        done.add(qid); print("unticked",qid,flush=True); time.sleep(0.6)
    if len(done)>=12: break
    subprocess.run(["adb","shell","input","swipe","540","1800","540","900","400"]); time.sleep(1)
x=dump(); print(re.findall(r'text="(\d+/25)"',x), sorted(done))
