# Arquitectura

```mermaid
flowchart TD
  UI[React] --> HTTP[FastAPI: adaptador HTTP]
  HTTP --> A[Aplicación: Services]
  A --> D[Dominio: Record y transiciones]
  A --> P[Puertos: IA y persistencia]
  O[Ollama] -.implementa.-> P
  B[Bedrock] -.implementa.-> P
  F[FakeAI] -.implementa.-> P
  S[SQLite] -.implementa.-> P
  Y[DynamoDB] -.implementa.-> P
  M[Memory] -.implementa.-> P
  C[Composition root] --> O & B & F & S & Y & M
```

El dominio contiene estados y reglas deterministas. La aplicación agrupa casos de uso por métodos de Services, construye prompts, valida salidas y coordina transacciones mediante `Repository.commit`. La infraestructura selecciona adaptadores mediante registros. Se decidió agrupar archivos en un MVP compacto; todavía no existe una entidad tipada y un repositorio específico para cada agregado.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant H as API
  participant S as Services
  participant R as Repository
  participant I as AI Port
  U->>H: Mensaje y token
  H->>S: Chat autorizado
  S->>R: Recuperar contexto
  S->>I: Solicitud normalizada
  I-->>S: Respuesta normalizada
  S->>R: Commit de mensajes y actividad
  S-->>H: Respuesta común
  H-->>U: JSON
```

```mermaid
stateDiagram-v2
  [*] --> not_started
  not_started --> in_progress: continuar
  in_progress --> in_progress: confirmar paso
  in_progress --> completed: finalizar con 100%
  not_started --> cancelled
  in_progress --> cancelled
```

Los adaptadores son síncronos; los endpoints `def` se ejecutan en threads administrados por FastAPI. La comprobación de disponibilidad no genera inferencias de pago. Los clientes se cierran al finalizar lifespan.
