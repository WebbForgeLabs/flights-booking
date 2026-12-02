# PRD: Reserva de passagem aérea (funil público)

## Problema

Um visitante anônimo precisa buscar voos, escolher um, revisar, pagar com cartão fictício e receber um reservation ID `FZ-XXXXXXXX`, sem conta e sem chave de API obrigatória.

## Aposta

Um funil de cinco telas, sem conta e sem tenant, que roda localmente sem nenhuma chave de API.

## Usuário

Visitante anônimo, 1 adulto, ida e volta, em português, valores em BRL.

## Dentro

- Busca por origem, destino, data de ida e data de volta
- Listagem de ofertas, revisão do itinerário, checkout com cartão fictício, confirmação com `FZ-XXXXXXXX`
- Fonte dos voos: catálogo local; com `DUFFEL_API_TOKEN` de teste, Duffel em modo sandbox

## Fora

Login, RBAC, tenant, cobrança real, e-mail, emissão de bilhete, bagagem, assento, multi-passageiro, só ida, deploy.

## Sucesso

- Percorrer o funil completo no browser e ver um `FZ-` válido
- Cartão recusado não cria reserva
- O preço cobrado é sempre o da oferta gravada no servidor
- PAN e CVV nunca são persistidos nem aparecem em resposta ou log
