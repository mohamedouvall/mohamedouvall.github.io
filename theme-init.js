/* applies saved/system theme before first paint to avoid a flash of the wrong theme --
   must run synchronously in <head>, before body renders, so it's a plain blocking
   <script src>, not deferred */
(function(){
  var saved = localStorage.getItem('theme');
  var light = saved ? saved === 'light' : true;
  if(light) document.documentElement.classList.add('light');
})();
