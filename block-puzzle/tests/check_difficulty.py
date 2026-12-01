"""Exercise the actual game UI and difficulty-specific rules in a temporary browser."""
import check_haptics

check_haptics.CHECK = r'''<!doctype html><meta charset="utf-8"><title>Difficulty checks</title>
<pre id="result">WAIT</pre><script>
(async () => {
  const checks = [];
  const check = (value,label) => { if (!value) throw Error(label); checks.push(label); };
  async function game() {
    const frame = document.createElement('iframe'); frame.width=430;frame.height=1000;
    const ready = new Promise(resolve=>frame.onload=resolve); frame.src='/__game?mode=normal';document.body.append(frame);await ready;
    const w=frame.contentWindow,d=frame.contentDocument,$=id=>d.getElementById(id);
    const number=id=>Number($(id).textContent.replaceAll(',',''));
    const choose=mode=>{ $('difficultyForm').elements.difficulty.value=mode;$('difficultyForm').dispatchEvent(new w.Event('change',{bubbles:true})); };
    const start=mode=>{choose(mode);$('difficultyForm').requestSubmit();};
    const tap=(slot,x,y)=>{d.querySelector('[data-slot="'+slot+'"]').click();$('board').querySelector('[data-x="'+x+'"][data-y="'+y+'"]').click();};
    return {frame,w,d,$,number,choose,start,tap};
  }
  try {
    localStorage.clear();localStorage.setItem('block-puzzle-best-v1','120');
    let g=await game();
    check(g.$('difficultyDialog').open,'difficulty picker appears before playing');
    check(!g.$('tray').children.length && [...g.$('board').children].every(c=>c.disabled),'game does not deal or accept placements before selecting difficulty');
    check(g.$('difficultyForm').elements.difficulty.value==='easy','first visit recommends easy');
    const cancelled=new g.w.Event('cancel',{cancelable:true});g.$('difficultyDialog').dispatchEvent(cancelled);
    check(cancelled.defaultPrevented && g.$('difficultyDialog').open,'initial picker cannot be dismissed without choosing');
    check(g.$('standardBest').textContent==='120' && g.$('easyBest').textContent==='0','original best score is preserved as standard record');
    const R=g.w.BlockPuzzleRules;
    const ids=pool=>pool.map(s=>s.id).join(',');
    const easyIds='0,1,2,3,4,5,6,7,8,9,20,21,22,23,30';
    check(ids(R.availableShapes('easy',1))===easyIds && R.availableShapes('easy',1).length===15,'easy pool contains exactly 15 small shapes, including corners, T pieces and a cross');
    check(R.availableShapes('easy',1).every(shape=>shape.width<=3 && shape.height<=3 && shape.cells.length<=5),'all easy pieces stay within 3x3 and at most five cells');
    check([2,3,10,100].every(level=>ids(R.availableShapes('easy',level))===easyIds),'easy pool remains the same 15 shapes at every level');
    check(g.d.querySelector('.mode-description').textContent.includes('15 款'),'entry picker describes the updated easy shape count');
    check([1,2,3].map(level=>R.availableShapes('standard',level).length).join(',')==='28,34,37','standard unlocks original 28/34/37 shapes');
    let deals=[];const originalPool=R.availableShapes;
    R.availableShapes=(mode,level)=>{deals.push({mode,level});return originalPool(mode,level);};
    g.start('easy');
    check(g.$('difficultyHint').textContent.includes('15 款'),'in-game difficulty hint describes 15 shapes');
    check(!g.$('difficultyDialog').open && g.$('difficultyName').textContent==='簡單模式' && g.$('tray').children.length===3,'easy selection starts a playable hand');
    check(deals.at(-1).mode==='easy' && g.$('bestLabel').textContent==='簡單最高紀錄','actual dealing and score label use selected mode');
    g.tap(0,0,0);
    check(g.number('score')===5 && localStorage.getItem('block-puzzle-best-easy-v1')==='5' && localStorage.getItem('block-puzzle-best-v1')==='120','easy placement saves only the easy record');
    g.tap(1,1,0);g.tap(2,3,0);
    check(deals.length===2 && deals.every(d=>d.mode==='easy') && g.number('score')===25,'next hand continues using easy shapes');
    g.$('difficultyButton').click();g.choose('standard');g.$('difficultyReturnButton').click();
    check(g.number('score')===25 && g.d.querySelectorAll('.cell.filled').length===5 && g.$('difficultyName').textContent==='簡單模式','cancelling mode change preserves current board, score and mode');
    g.$('difficultyButton').click();g.start('standard');
    check(g.number('score')===0 && g.number('best')===120 && !g.d.querySelector('.cell.filled') && g.$('difficultyName').textContent==='標準模式','switching difficulty starts fresh without erasing standard record');
    check(deals.at(-1).mode==='standard' && localStorage.getItem('block-puzzle-difficulty-v1')==='standard','chosen standard mode is used and remembered');
    g.tap(0,0,0);
    check(g.number('score')===5 && localStorage.getItem('block-puzzle-best-easy-v1')==='25','standard score does not overwrite easy record');
    check(!g.w.gameErrors.length,'no browser errors through difficulty changes');g.frame.remove();
    g=await game();
    check(g.$('difficultyDialog').open && g.$('difficultyForm').elements.difficulty.value==='standard','reload still asks difficulty and remembers last choice');
    check(g.$('easyBest').textContent==='25' && g.$('standardBest').textContent==='120','both records survive reloading');
    const rect=g.$('difficultyDialog').getBoundingClientRect();
    check(rect.left>=0 && rect.right<=g.w.innerWidth && g.$('difficultyDialog').scrollWidth<=g.$('difficultyDialog').clientWidth,'difficulty choices fit phone width without horizontal overflow');
    g.frame.width=900;g.frame.height=430;await new Promise(resolve=>setTimeout(resolve,150));
    check(g.w.getComputedStyle(g.d.querySelector('.difficulty-options')).gridTemplateColumns.split(' ').length===2 && g.$('difficultyDialog').getBoundingClientRect().height<=g.w.innerHeight,'landscape layout uses two columns and stays within viewport');
    g.start('easy');g.tap(0,0,0);g.$('newGameButton').click();g.$('dialogConfirm').click();
    check(g.number('score')===0 && g.number('best')===25 && g.$('difficultyName').textContent==='簡單模式' && !g.$('difficultyDialog').open,'restart keeps selected mode and its record');
    check(!g.w.gameErrors.length,'no browser errors after reload and restart');g.frame.remove();
    localStorage.setItem('block-puzzle-difficulty-v1','toString');
    g=await game();
    check(g.$('difficultyDialog').open && g.$('difficultyForm').elements.difficulty.value==='easy' && !g.w.gameErrors.length,'invalid saved difficulty falls back safely to easy');g.frame.remove();
    document.getElementById('result').textContent=JSON.stringify({ok:true,count:checks.length,checks});
  } catch(error) {document.getElementById('result').textContent=JSON.stringify({ok:false,checks,error:error.stack});}
})();
</script>'''

if __name__ == '__main__':
    check_haptics.main()
