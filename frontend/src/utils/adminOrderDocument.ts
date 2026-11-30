import baseUrl from '@/redux/api/baseUrl';

export async function fetchAdminOrderInvoiceHtml(orderNumber) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const response = await fetch(`${baseUrl}/admin/orders/${encodeURIComponent(orderNumber)}/invoice`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: 'text/html',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to load invoice');
  }

  return response.text();
}

export async function printAdminOrderInvoice(orderNumber) {
  const html = await fetchAdminOrderInvoiceHtml(orderNumber);
  const printWindow = window.open('', '_blank', 'noopener,noreferrer');

  if (!printWindow) {
    throw new Error('Pop-up blocked. Please allow pop-ups to print.');
  }

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

export async function downloadAdminOrderInvoice(orderNumber) {
  const html = await fetchAdminOrderInvoiceHtml(orderNumber);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice-${orderNumber}.html`;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadAdminOrderTicket(ticketUrl) {
  if (!ticketUrl) return;
  window.open(ticketUrl, '_blank', 'noopener,noreferrer');
}
