import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer
} from '@react-pdf/renderer'
import {
  MODALITY_LABEL,
  pdfImage,
  receiptDate,
  receiptNumber,
  usd
} from '@/shared/lib/format'
import type { Receipt } from '@/shared/types'
import { LOGO } from './logo'

/** The table always shows at least this many rows, like the paper template. */
const MIN_ROWS = 8

// Colors of the client's template. A PDF cannot read the site's CSS variables.
const styles = StyleSheet.create({
  page: { padding: 44, fontSize: 10, color: '#000000' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 22, fontFamily: 'Helvetica-Bold' },
  number: { marginTop: 2, marginBottom: 12, color: '#5c5c66' },
  field: { marginBottom: 8 },
  bold: { fontFamily: 'Helvetica-Bold' },
  logo: { width: 92, height: 81 },
  table: { marginTop: 20, borderTop: '1 solid #000000', borderLeft: '1 solid #000000' },
  head: { flexDirection: 'row', backgroundColor: '#e5a8f0', fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', minHeight: 30 },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
    borderRight: '1 solid #000000',
    borderBottom: '1 solid #000000',
    textAlign: 'center'
  },
  ref: { width: '17%' },
  model: { width: '50%' },
  price: { width: '19%' },
  units: { width: '14%' },
  thumb: { width: 62, height: 30, objectFit: 'contain' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  proofColumn: { width: '55%' },
  heading: { fontSize: 13, fontFamily: 'Helvetica-Bold', marginBottom: 8 },
  proof: { maxHeight: 220, maxWidth: 200, objectFit: 'contain' },
  totals: { width: '33%' },
  box: {
    padding: 8,
    marginBottom: 8,
    border: '1 solid #000000',
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff'
  },
  footer: { marginTop: 24, fontSize: 8, textAlign: 'center', color: '#5c5c66' },
  void: { fontSize: 20, fontFamily: 'Helvetica-Bold', color: '#ff4d4d' }
})

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.field}>
      <Text style={styles.bold}>{label}: </Text>
      {value}
    </Text>
  )
}

function Row({ cells }: { cells: React.ReactNode[] }) {
  const widths = [styles.ref, styles.model, styles.price, styles.units]
  return (
    <View style={styles.row} wrap={false}>
      {cells.map((content, i) => (
        <View key={i} style={[styles.cell, widths[i]]}>
          {content}
        </View>
      ))}
    </View>
  )
}

function ReceiptPdf({ receipt }: { receipt: Receipt }) {
  const proof = pdfImage(receipt.comprobante, 600)
  const { identificacion, direccion } = receipt.negocio
  const blanks = Math.max(0, MIN_ROWS - receipt.items.length - (receipt.envio > 0 ? 1 : 0))

  return (
    <Document title={receiptNumber(receipt.numero)}>
      <Page size='A4' style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>NOTA DE VENTA</Text>
            <Text style={styles.number}>{receiptNumber(receipt.numero)}</Text>
            <Field label='Cliente' value={receipt.comprador} />
            <Field label='Vendedor' value={receipt.vendedor ?? ''} />
            <Field label='Modalidad' value={MODALITY_LABEL[receipt.modalidad]} />
            <Field label='Método de pago' value={receipt.metodo_pago ?? ''} />
            <Field
              label={receipt.modalidad === 'preventa' ? 'Fecha de reserva' : 'Fecha de venta'}
              value={receiptDate(receipt.fecha)}
            />
            <Field label='Fecha de actualización' value={receiptDate(receipt.actualizada)} />
            {receipt.estado === 'cancelada' && <Text style={styles.void}>ANULADA</Text>}
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={LOGO} style={styles.logo} />
        </View>

        <View style={styles.table}>
          <View style={styles.head}>
            {[
              [styles.ref, 'Referencia'],
              [styles.model, 'Modelo / Ítem'],
              [styles.price, 'Precio'],
              [styles.units, 'Unidades']
            ].map(([width, label], i) => (
              <View key={i} style={[styles.cell, width as typeof styles.ref, { paddingVertical: 7 }]}>
                <Text>{label as string}</Text>
              </View>
            ))}
          </View>
          {receipt.items.map((item, i) => {
            const thumb = pdfImage(item.imagen, 200)
            return (
              <Row
                key={i}
                cells={[
                  // eslint-disable-next-line jsx-a11y/alt-text
                  thumb ? <Image key='img' src={thumb} style={styles.thumb} /> : null,
                  <Text key='name' style={styles.bold}>{item.nombre}</Text>,
                  <Text key='price'>{usd(item.precio).replace(',00', '')}</Text>,
                  <Text key='units'>{item.cantidad}</Text>
                ]}
              />
            )
          })}
          {receipt.envio > 0 && (
            <Row
              cells={[
                null,
                <Text key='name' style={styles.bold}>Envío</Text>,
                <Text key='price'>{usd(receipt.envio)}</Text>,
                null
              ]}
            />
          )}
          {Array.from({ length: blanks }, (_, i) => (
            <Row key={`blank-${i}`} cells={[null, null, null, null]} />
          ))}
        </View>

        <View style={styles.bottom} wrap={false}>
          <View style={styles.proofColumn}>
            <Text style={styles.heading}>Comprobante de pago</Text>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {proof && <Image src={proof} style={styles.proof} />}
          </View>
          <View style={styles.totals}>
            <Text style={[styles.box, { backgroundColor: '#000000' }]}>
              Total: USD {usd(receipt.total)}
            </Text>
            <Text style={[styles.box, { backgroundColor: '#00c46a' }]}>
              Abonado: USD {usd(receipt.abonado)}
            </Text>
            <Text style={[styles.box, { backgroundColor: '#ff5a5a' }]}>
              Pendiente: USD {usd(receipt.total - receipt.abonado)}
            </Text>
            <Text style={styles.heading}>Nota</Text>
            <Text>{receipt.notas ?? ''}</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          {[identificacion, direccion, 'Comprobante interno sin validez tributaria']
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </Page>
    </Document>
  )
}

export const renderReceipt = (receipt: Receipt) =>
  renderToBuffer(<ReceiptPdf receipt={receipt} />)
