# Max dos Milhões

**Gancho no primeiro quadro. Uma pergunta que sustenta o vídeo. Resposta que fecha a história e conduz de volta ao começo.**

Leia as [regras permanentes](AGENTS.md) e o [guia visual, roteiro e checklist](DIRECAO.md) a cada episódio.

![Exemplo de tipografia sobre a cena do Max com o celular](referencia.png)

## Cena de referência

Execute `python3 -m http.server 8080 --bind 127.0.0.1` na raiz e abra [a cena](http://127.0.0.1:8080/cena/) em navegador com WebGL. A demonstração silenciosa percorre um trecho do movimento para inspeção de luz, pose e tipografia. A velocidade da prévia depende da GPU. Para exportar, renderize cada instante com `draw(quadro / 60)` após a resolução de `ready`. A composição de texto fica no HTML, fora do canvas. Capture a composição inteira.

O arquivo [scene.js](cena/scene.js) preserva o modelo e a animação de referência do episódio “O aumento”. O roteiro de Brasil × EUA no guia é uma proposta para a próxima montagem.

## Diagnóstico de cadência

Execute `python3 verificar.py diagnostico.csv`. A saída 1 é esperada neste exemplo. Sete planos de Brasil × EUA tinham menos quadros de origem do que o necessário. Na montagem original a 24 fps, o primeiro usava 34 para preencher 76. A razão calculada no roteiro é independente da cadência visual.

Para um novo vídeo, informe em CSV o nome do plano, início e fim em segundos, fps de saída e quantidade de quadros distintos de origem disponíveis. O verificador reprova taxas diferentes de 60 fps e planos sem quadros distintos suficientes para 60 fps. Ele não analisa pixels nem substitui a revisão do MP4.

Three.js e RoundedBoxGeometry seguem a licença em cena/THREE-LICENSE.txt. As fontes incluem as respectivas licenças OFL em cena/.
