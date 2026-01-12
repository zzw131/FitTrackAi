
// ==========================================
// 数据同步与导出服务 (Sync Service)
// ==========================================

/**
 * 生成并下载 CSV 文件
 */
export function generateCSVAndDownload(parsedData: any[]) {
  if (!parsedData || parsedData.length === 0) return;

  const headers = Object.keys(parsedData[0]);
  
  const bom = "\uFEFF";
  const csvContent = [
    headers.join(','),
    ...parsedData.map(row => {
      return headers.map(fieldName => {
        const val = row[fieldName] === undefined || row[fieldName] === null ? '' : String(row[fieldName]);
        // Simple CSV escaping for quotes/commas
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      }).join(',');
    })
  ].join('\n');

  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  const dateStr = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
  link.setAttribute("download", `饮食记录_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * 异步函数：同步到阿里云ECS部署的WPS表格同步接口
 * 修改：不再弹出 alert，而是返回结果对象
 */
export async function syncToMyWpsTable(parsedData: any[]) {
  const url = "https://www.mywebzzw.top/api/sync-fitness";

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ data: parsedData })
    });

    if (!response.ok) {
       throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result; // Expecting { success: true, msg: ... } or { success: false, msg: ... }

  } catch (err: any) {
    console.error("WPS表格同步失败：", err);
    return { success: false, msg: `网络错误: ${err.message}` };
  }
}

/**
 * 总执行函数：一键执行【导出本地CSV】+【同步WPS表格】
 */
export async function exportAndSync(parsedData: any[]) {
  // 1. Download CSV
  generateCSVAndDownload(parsedData);
  
  // 2. Sync to cloud (Result handled by caller if needed, here purely utility)
  await syncToMyWpsTable(parsedData);
}