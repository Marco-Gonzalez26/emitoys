// One entry per Excel template. Column names match the database columns.

export type ImportType = 'marcas' | 'productos' | 'contactos' | 'ordenes'

export type Column = {
  key: string
  required?: boolean
  help: string
  example: string
  /** Shown as a dropdown in the sheet */
  options?: string[]
  /** Keeps Excel from eating leading zeros */
  text?: boolean
}

export const ESCALAS = ['1:64', '1:43', '1:18', '1:12']
export const ESTADOS_PRODUCTO = ['disponible', 'pre_venta', 'agotado']
export const ESTADOS_ORDEN = ['pendiente', 'confirmada', 'enviada', 'entregada', 'cancelada']
export const MODALIDADES = ['inmediata', 'preventa']
const SI_NO = ['si', 'no']

export const TEMPLATES: Record<
  ImportType,
  { label: string; note: string; columns: Column[] }
> = {
  marcas: {
    label: 'Marcas',
    note: 'Una fila por marca.',
    columns: [
      { key: 'nombre', required: true, help: 'Nombre de la marca.', example: 'Mini GT' },
      { key: 'color_hex', required: true, help: 'Color en formato #RRGGBB.', example: '#FFB3E6' },
      { key: 'slug', help: 'Parte de la dirección web. Si lo dejas vacío se crea solo.', example: 'mini-gt' },
      { key: 'orden', help: 'Posición en la tienda.', example: '1' },
      { key: 'logo_url', help: 'Enlace a una imagen ya publicada.', example: '' }
    ]
  },
  productos: {
    label: 'Productos',
    note: 'Una fila por producto. Las marcas deben existir antes: impórtalas primero.',
    columns: [
      { key: 'nombre', required: true, help: 'Nombre del producto.', example: 'Mini GT Nissan Skyline' },
      { key: 'marca', required: true, help: 'Nombre de una marca que ya exista.', example: 'Mini GT' },
      { key: 'precio', required: true, help: 'Precio en dólares.', example: '24' },
      { key: 'stock', required: true, help: 'Unidades disponibles.', example: '3' },
      { key: 'codigo', help: 'Código propio. No puede repetirse.', example: 'MGT-1182', text: true },
      { key: 'escala', help: 'Escala del modelo.', example: '1:64', options: ESCALAS, text: true },
      { key: 'precio_oferta', help: 'Precio rebajado, si tiene.', example: '' },
      { key: 'estado', help: 'Vacío = disponible, o agotado si el stock es 0.', example: 'disponible', options: ESTADOS_PRODUCTO },
      { key: 'descripcion', help: 'Texto libre.', example: '' },
      { key: 'es_destacado', help: 'Vacío = no.', example: 'no', options: SI_NO },
      { key: 'es_nuevo', help: 'Vacío = no.', example: 'si', options: SI_NO },
      { key: 'pre_venta_fecha_cierre', help: 'Solo pre-ventas. Formato dd/mm/aaaa.', example: '' },
      { key: 'pre_venta_cupo_total', help: 'Solo pre-ventas: cupos totales.', example: '' },
      { key: 'imagen_url', help: 'Enlace de Cloudinary o Supabase. Si no tienes, súbela después.', example: '' }
    ]
  },
  contactos: {
    label: 'Clientes',
    note: 'Se guardan como contactos para el autorrelleno. No se crean cuentas ni se envían correos.',
    columns: [
      { key: 'nombre', required: true, help: 'Nombre del cliente.', example: 'Ana Pérez' },
      { key: 'correo', help: 'Si luego crea su cuenta con este correo, verá sus órdenes.', example: 'ana@correo.com' },
      { key: 'telefono', help: 'Número de WhatsApp.', example: '0991234567', text: true }
    ]
  },
  ordenes: {
    label: 'Órdenes antiguas',
    note: 'Una fila por producto vendido. Las filas con la misma referencia forman una orden; los datos de la orden se toman de la primera. No descuentan stock ni envían correos.',
    columns: [
      { key: 'referencia', required: true, help: 'Tu número o código de la venta. No puede repetirse entre ventas.', example: 'V-001', text: true },
      { key: 'fecha', required: true, help: 'Fecha de la venta, dd/mm/aaaa.', example: '15/10/2026' },
      { key: 'comprador_nombre', required: true, help: 'Nombre del comprador.', example: 'Ana Pérez' },
      { key: 'producto', required: true, help: 'Código o nombre. Si no existe en el catálogo se guarda como texto.', example: 'Mini GT Nissan Skyline', text: true },
      { key: 'cantidad', required: true, help: 'Unidades.', example: '1' },
      { key: 'precio_unidad', required: true, help: 'Precio cobrado por unidad.', example: '24' },
      { key: 'estado', help: 'Vacío = entregada.', example: 'entregada', options: ESTADOS_ORDEN },
      { key: 'comprador_correo', help: 'Opcional.', example: 'ana@correo.com' },
      { key: 'comprador_telefono', help: 'Opcional.', example: '0991234567', text: true },
      { key: 'costo_envio', help: 'Vacío = 0.', example: '6' },
      { key: 'abonado', help: 'Vacío = pagada completa (0 si está cancelada).', example: '' },
      { key: 'modalidad', help: 'Vacío = inmediata.', example: 'inmediata', options: MODALIDADES },
      { key: 'metodo_pago', help: 'Opcional.', example: 'Transferencia' },
      { key: 'vendedor', help: 'Opcional.', example: '' },
      { key: 'notas', help: 'El cliente puede verlas.', example: '' }
    ]
  }
}

export const IMPORT_TYPES = Object.keys(TEMPLATES) as ImportType[]
