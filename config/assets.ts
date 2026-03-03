export const getAssetUrl = (path: string): string => {
  // 1. 如果是完整的网络链接 (http/https)，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // 2. 清理文件名开头的斜杠，防止双斜杠
  const filename = path.startsWith('/') ? path.slice(1) : path;

  // 3. 返回 Nginx 映射的 URL 路径
  // 对应服务器目录: /www/wwwroot/www.mywebzzw.top/external_assets/images/
  return `/external_assets/images/${filename}`;
};