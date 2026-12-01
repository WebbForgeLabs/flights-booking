# Spec: reserva-voo

**Approved**: 2026-11-30 - user: "Implement the plan as specified, it is attached for your reference."

Notação EARS. IDs `CATEGORIA-NN`. Cada critério tem um check em `tasks.md`.

## Busca

- **BUSCA-01** WHEN o visitante envia origem, destino, ida e volta válidos THEN the system SHALL gravar a busca, gerar ofertas e devolver o id da busca com as ofertas e a fonte (`catalogo` ou `duffel`).
- **BUSCA-02** WHEN a origem é igual ao destino THEN the system SHALL responder `400 invalid_body`.
- **BUSCA-03** WHEN a data de ida é anterior a hoje em `America/Sao_Paulo` THEN the system SHALL responder `400 invalid_body`.
- **BUSCA-04** WHEN a data de volta é anterior à ida THEN the system SHALL responder `400 invalid_body`.
- **BUSCA-05** WHEN o par IATA é válido mas não há rota pré-definida THEN the system SHALL devolver ofertas geradas, nunca lista vazia.
- **BUSCA-06** WHEN `DUFFEL_API_TOKEN` está definido e a chamada falha THEN the system SHALL usar o catálogo e gravar `fonte: catalogo`.
- **BUSCA-07** WHEN o corpo contém campo desconhecido THEN the system SHALL ignorá-lo.

## Seleção e revisão

- **SEL-01** WHEN o visitante escolhe uma oferta existente THEN the system SHALL criar uma seleção e devolver seu id.
- **SEL-02** WHEN a oferta não existe THEN the system SHALL responder `404 selecao_inexistente`.
- **SEL-03** WHEN o visitante abre a revisão de uma seleção THEN the system SHALL devolver itinerário de ida e volta e total em centavos.

## Pagamento e reserva

- **PAG-01** WHEN os dados do viajante e do cartão são válidos e o cartão é `4242424242424242` THEN the system SHALL criar a reserva e devolver `reservationId` no formato `FZ-` + 8 caracteres.
- **PAG-02** WHEN o cartão é `4000000000000002` THEN the system SHALL responder `402 pagamento_recusado` e SHALL NOT criar reserva.
- **PAG-03** WHEN o número falha no Luhn, a validade está no passado ou o CVV não tem 3 dígitos THEN the system SHALL responder `400 invalid_body` e SHALL NOT criar reserva.
- **PAG-04** WHEN o body do checkout traz um valor THEN the system SHALL cobrar o valor da oferta gravada.
- **PAG-05** WHEN uma reserva é criada THEN the system SHALL persistir apenas os 4 últimos dígitos do cartão.
- **PAG-06** WHEN a resposta ou o log é emitido THEN the system SHALL NOT conter número completo nem CVV.
- **PAG-07** WHEN o visitante abre `GET /reservas/:id` THEN the system SHALL devolver rota, datas, total, viajante e `cartaoFinal`.

## Segurança

- **SEG-01** WHEN um POST chega sem o par cookie `fz_csrf` e header `x-csrf-token` iguais THEN the system SHALL responder `403 csrf_failed`.
- **SEG-02** WHEN um POST chega ao BFF com `Origin` diferente do host THEN the system SHALL responder `403 csrf_failed`.
- **SEG-03** WHEN o caminho do BFF não está na allowlist ou contém `..` THEN the system SHALL responder `404 not_found`.
- **SEG-04** WHEN `POST /buscas` ou `POST /reservas` excede o limite por IP THEN the system SHALL responder `429`.
- **SEG-05** WHEN uma página é servida THEN the system SHALL enviar CSP com nonce por requisição e `frame-ancestors 'none'`.

## Telas

- **UI-01** WHEN o visitante conclui a busca THEN the system SHALL mostrar a listagem com companhia, horários, duração, paradas e preço.
- **UI-02** WHEN a fonte é `catalogo` THEN the system SHALL mostrar aviso de resultados demonstrativos.
- **UI-03** WHEN o visitante está na revisão THEN the system SHALL oferecer "Voltar" (para a listagem) e "Prosseguir" (para o checkout).
- **UI-04** WHEN a reserva é criada THEN the system SHALL mostrar o reservation ID na confirmação.
- **UI-05** WHEN o pagamento é recusado THEN the system SHALL manter o visitante no checkout com a mensagem de recusa.

## Implicit requirements sweep

| Dimensão | Tratamento |
| --- | --- |
| Persistência | Postgres; `MemoryStore` em dev e teste |
| Auth | Nenhuma; anti-CSRF anônimo |
| Concorrência | `reservation_id` único; colisão gera novo código |
| Erros | Envelope `{ error: code }`, sem mensagem interna |
| Tempo | Relógio injetado `now`; fuso `America/Sao_Paulo` |
| Privacidade | PAN e CVV nunca persistem |
| Refresh | Revisão, checkout e confirmação são `GET` por id |

## Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | 1 adulto, sempre ida e volta |
| A-02 | Moeda BRL; ofertas Duffel em outra moeda mantêm a moeda devolvida |
| A-03 | Rate limit de 30 buscas e 10 reservas por minuto por IP |
