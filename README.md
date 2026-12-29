# KN3X Estimate

Herramienta de presupuestos de KN3X Project LLC.

## Acceso privado y usuarios

El repositorio incluye una pantalla de inicio de sesión y un servidor Node.js para ejecutarlo en la NUC. El administrador puede crear y suspender usuarios normales; esas cuentas no tienen permisos para administrar usuarios.

Lee [ACCESO-NUC.md](ACCESO-NUC.md) para crear tu cuenta principal y activar el servidor. Requiere Node.js 22.13 o posterior y no usa paquetes adicionales.

```text
npm run create-admin
npm start
```

GitHub Pages no ejecuta el servidor. La herramienta pública sigue disponible hasta activar el acceso privado desde la NUC. El servidor privado guarda los presupuestos en su directorio de datos.

Pruebas: `npm test` (o `node --test server/auth.test.mjs`).

## Presupuestos en el servidor privado

- **Guardar** registra un presupuesto pendiente, incluidas sus fotos. **Finalizar** valida los datos y conserva el número. Solo los finalizados se ofrecen para facturar.
- **Recent estimate** muestra los últimos diez presupuestos creados o abiertos por la cuenta actual. **Abrir** permite buscar todos los presupuestos de la empresa por cliente o número.
- El archivo `estimates.sqlite` se guarda en `DATA_DIR` o en `~/.kn3x-estimate`. El servidor inicia la numeración en PN-100001. Los datos locales de prueba quedan fuera del servidor.
- La página estática no dispone del servidor de presupuestos. Para utilizar ambos listados, entra en KN3X desde la NUC con tu cuenta.
