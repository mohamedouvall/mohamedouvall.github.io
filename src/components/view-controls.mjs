// One small navigation control for the drawings and the photo sequence.
export function viewControls(tr, id, title) {
  const action = tr
    ? ["Önceki görünüm", "Sonraki görünüm"]
    : ["Previous view", "Next view"];
  return [-1, 1]
    .map(
      (dir, i) =>
        `<button hidden class="step" type="button" data-view="${dir}" aria-label="${action[i]} · ${title}" aria-controls="${id}"><svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M2 10H18m-6-6 6 6-6 6"/></svg></button>`,
    )
    .join("");
}
