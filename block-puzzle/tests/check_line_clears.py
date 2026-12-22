"""Verify horizontal, vertical, and simultaneous clears through the game UI."""
import check_haptics

check_haptics.CHECK = r'''<!doctype html><meta charset="utf-8"><title>Line clear checks</title>
<pre id="result">WAIT</pre><script>
(async () => {
  const checks = [];
  const check = (value, label) => { if (!value) throw Error(label); checks.push(label); };

  async function placeAtIntersection(label, { row, column, keepBlock }) {
    const frame = document.createElement('iframe');
    const ready = new Promise(resolve => frame.onload = resolve);
    frame.src = '/__game?mode=normal';
    document.body.append(frame);
    await ready;
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const R = w.BlockPuzzleRules;
      const board = R.emptyBoard();
      const x = 3, y = 4;
      const color = R.shapes[0].color;
      for (let i = 0; i < R.SIZE; i++) {
        if (row && i !== x) board[y][i] = color;
        if (column && i !== y) board[i][x] = color;
      }
      if (keepBlock) board[0][0] = color;
      R.emptyBoard = () => board;

      const form = d.getElementById('difficultyForm');
      form.elements.difficulty.value = 'standard';
      form.requestSubmit();
      d.querySelector('[data-slot="0"]').click();
      d.querySelector(`[data-x="${x}"][data-y="${y}"]`).click();

      const lineCount = Number(row) + Number(column);
      const clearing = [...d.querySelectorAll('.cell.clearing')];
      check(clearing.length === (row && column ? 15 : 8) && clearing.every(cell =>
        (row && Number(cell.dataset.y) === y) || (column && Number(cell.dataset.x) === x)
      ), label + ': animates exactly the cells on completed lines');

      await new Promise(resolve => setTimeout(resolve, 400));
      const filled = [...d.querySelectorAll('.cell.filled')];
      check(keepBlock ? filled.length === 1 && filled[0].dataset.x === '0' && filled[0].dataset.y === '0' : filled.length === 0,
        label + ': clears the lines and leaves other blocks in place');
      const score = Number(d.getElementById('score').textContent.replaceAll(',', ''));
      check(score === 5 + (lineCount ** 2) * 100 + (keepBlock ? 0 : 1200) &&
        Number(d.getElementById('lines').textContent) === lineCount &&
        Number(d.getElementById('progress').getAttribute('aria-valuenow')) === lineCount,
        label + ': updates score, line count, and level progress');
      check(d.getElementById('celebration').hidden === keepBlock && !w.gameErrors.length,
        label + ': celebrates only a full board clear and reports no browser errors');
    } finally {
      frame.remove();
    }
  }

  try {
    await placeAtIntersection('horizontal', { row:true, column:false, keepBlock:true });
    await placeAtIntersection('vertical', { row:false, column:true, keepBlock:true });
    await placeAtIntersection('horizontal and vertical together', { row:true, column:true, keepBlock:false });
    document.getElementById('result').textContent = JSON.stringify({ok:true,count:checks.length,checks});
  } catch (error) {
    document.getElementById('result').textContent = JSON.stringify({ok:false,checks,error:error.stack});
  }
})();
</script>'''

if __name__ == '__main__':
    check_haptics.main()
