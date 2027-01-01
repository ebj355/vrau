import { Link } from 'react-router-dom'
import { useTitulo } from '../ui/Basicos'
import { ATUALIZADO, ContatoDados } from './Legal'

export default function Privacidade() {
  useTitulo('Política de privacidade')
  return (<>
    <h1>Política de privacidade</h1><p className="ap">Última atualização: {ATUALIZADO}</p>
    <p>O Vrau liga empresas e profissionais para trabalhos por um dia. Esta página explica, sem rodeios, quais dados usamos, por que e por quanto tempo. Ela vale para o app Android e para este site, e segue a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
    <h2>1. Quem cuida dos seus dados</h2><p>O controlador é a organização responsável pelo Vrau. <mark>Razão social, CNPJ, endereço e nome do encarregado serão informados aqui antes da publicação.</mark></p>
    <h2>2. Que dados usamos</h2>
    <h3>De quem trabalha</h3>
    <ul><li><strong>Cadastro:</strong> nome, CPF, data de nascimento, celular e e-mail.</li><li><strong>Documentos:</strong> documento com foto e selfie; para motoboy, CNH e certificado do curso de motofrete.</li><li><strong>Perfil:</strong> foto, resumo, cursos e experiências, se você preencher.</li><li><strong>Pagamento:</strong> chave Pix e histórico de valores.</li><li><strong>Busca:</strong> endereço base com a posição no mapa, raio, dias livres e favoritos.</li><li><strong>Contato de emergência:</strong> nome e telefone, se você informar. Avise a pessoa.</li></ul>
    <h3>De quem contrata</h3>
    <ul><li><strong>Empresa:</strong> CNPJ, razão social, nome fantasia, ramo, telefone, logo e lojas com endereço e posição no mapa.</li><li><strong>Responsável:</strong> nome, e-mail, documento com foto e cartão CNPJ.</li><li><strong>Equipe:</strong> nome, e-mail e nível de acesso de quem você convidar.</li></ul>
    <h3>Do uso, nos dois lados</h3>
    <ul><li>Pedidos, turnos, horários de chegada, início e saída, faltas e cancelamentos.</li><li>Mensagens do turno, avaliações, relatos de ocorrência e as fotos que você anexar.</li><li>Pedidos de ajuda e o identificador do aparelho para enviar notificações.</li><li>Registros de ações importantes da conta, para segurança.</li></ul>
    <p>Não usamos dados para publicidade de terceiros e não vendemos dados.</p>
    <h2>3. Localização</h2>
    <p>O app só lê sua localização em dois momentos, com ele aberto e com a sua permissão:</p>
    <ul><li><strong>Na busca</strong>, para mostrar vagas perto de você. A posição serve para calcular as distâncias e não fica guardada. Ao pedir uma vaga, guardamos só a distância até a loja.</li><li><strong>Na chegada</strong>, quando você toca para avisar que chegou. Conferimos se está perto da loja e guardamos só a distância em metros e o horário, nunca a posição.</li></ul>
    <p>Não acompanhamos você durante o turno nem com o app fechado. Sem a permissão, a busca usa o endereço base do seu cadastro. No site, a empresa pode usar a localização do computador para marcar a loja no mapa; isso também é opcional.</p>
    <h2>4. Para que usamos e com qual base legal</h2>
    <ul><li><strong>Prestar o serviço</strong> (execução de contrato): conta, busca, turnos, conversa, pagamento e avaliação.</li><li><strong>Evitar fraude e dar segurança</strong> (legítimo interesse e prevenção à fraude): conferência de documentos, códigos de chegada, análise de ocorrências e registros de ações.</li><li><strong>Cumprir a lei e defender direitos</strong> (obrigação legal e exercício regular de direitos): guarda de registros por prazo definido.</li><li><strong>Com sua permissão</strong> (consentimento): localização e notificações. Você pode retirar quando quiser nas configurações do celular.</li></ul>
    <p>A selfie é comparada com o documento por uma pessoa da equipe. Não fazemos reconhecimento facial automático.</p>
    <h2>5. Quem vê o quê</h2>
    <ul><li><strong>A empresa vê do profissional:</strong> nome, foto, resumo, cursos, experiências, nota, quantidade de turnos e de faltas, e a distância até a loja. <strong>Não vê</strong> CPF, nascimento, telefone, endereço, documentos nem chave Pix.</li><li><strong>Vrau Pro:</strong> empresa com vaga só Pro vê, de profissionais Pro da região, o primeiro nome, a foto, a nota e o número de turnos, para poder convidar. Quem desliga os avisos de vagas novas não aparece nessa lista.</li><li><strong>O profissional vê da empresa:</strong> nome, ramo, logo, lojas, nota e comentários de outros profissionais, com o primeiro nome de quem escreveu.</li><li><strong>A equipe Vrau vê</strong> cadastros, documentos e, em caso de ocorrência, os relatos, as provas e a conversa do turno. As consultas ficam registradas.</li></ul>
    <p>Foto de perfil e logo ficam em endereço público: quem tiver o link consegue abrir a imagem. Documentos e provas são privados e abrem só por link temporário.</p>
    <h2>6. Serviços que usamos</h2>
    <ul><li><strong>Supabase:</strong> login, banco de dados e arquivos.</li><li><strong>Serviços de notificação da Expo e do Google:</strong> entrega dos avisos no celular.</li><li><strong>OpenStreetMap:</strong> imagens do mapa e, quando a empresa clica em buscar, localização do endereço da loja.</li><li><strong>ViaCEP:</strong> endereço a partir do CEP digitado.</li></ul>
    <p>Alguns desses serviços podem guardar dados fora do Brasil, com as proteções exigidas pela lei. <mark>Antes de ativar pagamentos reais, a instituição de pagamento será incluída nesta lista.</mark> Também podemos entregar dados por ordem judicial ou exigência legal.</p>
    <h2>7. Por quanto tempo</h2>
    <ul><li><strong>Enquanto a conta existir:</strong> cadastro, turnos e pagamentos.</li><li><strong>90 dias:</strong> notificações.</li><li><strong>30 dias depois de excluir a conta ou trocar o arquivo:</strong> documentos.</li><li><strong>5 anos depois de excluir a conta:</strong> um registro mínimo com nome, CPF ou CNPJ e e-mail, além dos registros de turnos, pagamentos e ocorrências, para obrigações legais e disputas.</li></ul>
    <h2>8. Seus direitos</h2>
    <p>Você pode confirmar se tratamos seus dados, acessar, corrigir, pedir cópia, retirar consentimento, se opor a um uso, pedir revisão e excluir a conta. No app, você corrige o perfil e baixa seus dados. Para nome, CPF ou nascimento, peça pela Ajuda. Para apagar tudo, veja <Link to="/excluir-conta">como excluir a conta</Link>.</p>
    <p><ContatoDados /> Se não ficar satisfeito, você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).</p>
    <h2>9. Segurança</h2><p>O acesso usa código enviado por e-mail, a conexão é criptografada, documentos ficam em área privada e cada pessoa só alcança o que é seu. Nenhum sistema é infalível: se houver um incidente que possa causar dano a você, avisaremos você e a ANPD.</p>
    <h2>10. Menores de idade</h2><p>O Vrau é só para maiores de 18 anos.</p>
    <h2>11. Mudanças</h2><p>Se este texto mudar de forma importante, avisaremos no app e no portal antes de valer.</p>
  </>)
}
