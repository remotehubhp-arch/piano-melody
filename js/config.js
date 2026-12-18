/* Cấu hình môi trường chạy.
   - Trên Cloudflare (hocpiano.ungdung.cloud / *.workers.dev): API cùng origin qua Worker.
   - Local (localhost qua server.js/PM2): để trống = chế độ localStorage như cũ. */
(function () {
  var host = location.hostname || '';
  var isCloud = host === 'hocpiano.ungdung.cloud' || /\.workers\.dev$/.test(host) || /\.ungdung\.cloud$/.test(host);
  window.API_BASE = isCloud ? location.origin : '';
})();
