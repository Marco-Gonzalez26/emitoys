import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer
} from '@react-pdf/renderer'
import { money, orderDate, receiptNumber } from '@/shared/lib/format'
import type { Receipt } from '@/shared/types'

// A PDF cannot read the site's CSS variables, so it uses plain black and gray.
const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: '#1a1a1a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  title: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  bold: { fontFamily: 'Helvetica-Bold' },
  muted: { color: '#5c5c66' },
  right: { textAlign: 'right' },
  row: { flexDirection: 'row', paddingVertical: 6, borderBottom: '1 solid #e2e2e8' },
  name: { flex: 1, paddingRight: 8 },
  qty: { width: 40, textAlign: 'right' },
  amount: { width: 70, textAlign: 'right' },
  totals: { alignSelf: 'flex-end', width: 200, marginTop: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  void: { fontSize: 22, fontFamily: 'Helvetica-Bold', marginBottom: 12 },
  footer: { marginTop: 32, fontSize: 9, textAlign: 'center', color: '#5c5c66' }
})

function ReceiptPdf({ receipt }: { receipt: Receipt }) {
  const { negocio } = receipt
  return (
    <Document title={receiptNumber(receipt.numero)}>
      <Page size='A4' style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{negocio.nombre}</Text>
            {[negocio.identificacion, negocio.direccion, negocio.telefono, negocio.correo]
              .filter(Boolean)
              .map((line) => (
                <Text key={line} style={styles.muted}>
                  {line}
                </Text>
              ))}
          </View>
          <View style={styles.right}>
            <Text style={styles.title}>Nota de venta</Text>
            <Text style={styles.bold}>{receiptNumber(receipt.numero)}</Text>
            <Text style={styles.muted}>{orderDate(receipt.fecha)}</Text>
          </View>
        </View>

        {receipt.estado === 'cancelada' && <Text style={styles.void}>ANULADA</Text>}

        <Text style={{ marginBottom: 12 }}>
          <Text style={styles.bold}>Cliente: </Text>
          {receipt.comprador}
        </Text>

        <View style={[styles.row, styles.bold]}>
          <Text style={styles.name}>Producto</Text>
          <Text style={styles.qty}>Cant.</Text>
          <Text style={styles.amount}>Precio</Text>
          <Text style={styles.amount}>Importe</Text>
        </View>
        {receipt.items.map((item, i) => (
          <View key={i} style={styles.row} wrap={false}>
            <Text style={styles.name}>{item.nombre}</Text>
            <Text style={styles.qty}>{item.cantidad}</Text>
            <Text style={styles.amount}>{money(item.precio)}</Text>
            <Text style={styles.amount}>{money(item.precio * item.cantidad)}</Text>
          </View>
        ))}

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text>Subtotal</Text>
            <Text>{money(receipt.subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text>Envío</Text>
            <Text>{money(receipt.envio)}</Text>
          </View>
          <View style={[styles.totalRow, styles.bold, { fontSize: 13 }]}>
            <Text>Total</Text>
            <Text>{money(receipt.total)}</Text>
          </View>
        </View>

        {receipt.notas ? (
          <Text style={{ marginTop: 20 }}>
            <Text style={styles.bold}>Notas: </Text>
            {receipt.notas}
          </Text>
        ) : null}

        <Text style={styles.footer}>
          Comprobante interno. Documento sin validez tributaria.
        </Text>
      </Page>
    </Document>
  )
}

export const renderReceipt = (receipt: Receipt) =>
  renderToBuffer(<ReceiptPdf receipt={receipt} />)
