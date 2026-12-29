export function demonstration(p, t) {
  return p.id === 10
    ? '<div class="demo"><h3>' +
        t("LED sequence", "LED dizisi") +
        '</h3><div id="leds">' +
        Array.from({ length: 8 }, () => "<i></i>").join("") +
        "</div><label>" +
        t("Frame", "Kare") +
        ' <input id="frame" type="range" min="0" max="7" value="0"></label></div>'
    : "";
}
