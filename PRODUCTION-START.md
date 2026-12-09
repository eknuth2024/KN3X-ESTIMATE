# Inicio de operación real de KN3X

Confirmado por Emilio Knuth el 8 de diciembre de 2026:

- Los presupuestos, facturas, cobros, gastos y proyectos registrados hasta este punto son datos de prueba, no operaciones reales.
- La numeración utilizada hasta este punto también es de prueba.
- Al preparar el servidor para operar de verdad, iniciar los registros operativos vacíos y la numeración independiente de presupuestos y facturas desde sus bases acordadas: PN-100001 e I-100001.
- No importar automáticamente los datos locales de prueba de navegadores, teléfonos, tabletas o computadoras al servidor de producción.
- El cambio de servidor por sí solo no borra IndexedDB ni otros datos locales del navegador. La puesta en producción debe separar explícitamente el almacenamiento real del almacenamiento de prueba y evitar que una sincronización posterior reintroduzca los datos de prueba.
- Antes del inicio real, comprobar si se ha registrado alguna operación auténtica después de esta instrucción. No borrar operaciones reales posteriores por aplicar esta nota.
- Esta nota no ejecuta un borrado ni reinicia contadores en los equipos actuales. La limpieza corresponde a la puesta en producción.

## Trazabilidad de Admin

- Las correcciones y anulaciones de movimientos requieren motivo.
- Conservar valores anteriores y posteriores, fecha, usuario local disponible y comprobantes.
- Las anulaciones se excluyen de totales y gráficos, pero se conservan en el historial y en el reporte de movimientos.
- Los cobros vinculados a facturas recalculan el saldo sin borrar la factura y sin reutilizar números de recibos anulados.
- El historial local no es un registro inviolable ni sustituye autenticación, permisos, respaldos y controles del servidor que deberán definirse para producción.
- No es posible reconstruir datos borrados definitivamente ni motivos de cambios anteriores que no se hayan conservado.
- La revisión del contador determinará los requisitos fiscales y de conservación aplicables. Esta implementación no constituye certificación legal ni fiscal.

