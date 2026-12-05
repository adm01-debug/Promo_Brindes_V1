export interface CuratedPagePreview {
  title: string;
  description: string;
}

export function catalogPreviews(now = new Date()): Record<string, CuratedPagePreview> {
  return publicCatalogEditorialEntries(now);
}

export const occasionPreviews: Record<string, CuratedPagePreview> = {
  'ano-novo': { title: 'Ano Novo', description: 'Uma virada com espaço para agradecer, renovar vínculos e apresentar a energia do novo ciclo.' },
  'volta-ao-trabalho': { title: 'Volta ao trabalho', description: 'Uma oportunidade editorial para reativar a cultura depois das férias e começar o ano com cuidado.' },
  carnaval: { title: 'Carnaval', description: 'Cor, encontro e movimento para ativações que pedem presença de marca e alta circulação.' },
  'dia-da-mulher': { title: 'Dia Internacional da Mulher', description: 'Uma data para apoiar reconhecimento e equidade com uma mensagem coerente com as práticas da organização.' },
  'dia-do-consumidor': { title: 'Dia do Consumidor', description: 'Um ponto de contato para agradecer confiança, ouvir melhor e fortalecer a experiência do cliente.' },
  'dia-da-felicidade': { title: 'Dia Internacional da Felicidade', description: 'Um convite para criar pequenos momentos de bem-estar, conexão e cuidado coletivo.' },
  pascoa: { title: 'Páscoa', description: 'Uma celebração de partilha que funciona melhor quando a embalagem e a mensagem também contam a história.' },
  'dia-da-terra': { title: 'Dia da Terra', description: 'Uma ocasião para dar visibilidade a compromissos ambientais concretos e escolhas mais conscientes.' },
  'dia-do-trabalho': { title: 'Dia do Trabalho', description: 'Uma data para reconhecer contribuição, trajetórias e tudo o que só acontece porque existe um time.' },
  'dia-do-marketing': { title: 'Dia do Profissional de Marketing', description: 'A data de quem transforma contexto em ideia, ideia em campanha e campanha em conexão.' },
  'dia-das-maes': { title: 'Dia das Mães', description: 'Uma campanha que pede escuta, pluralidade e liberdade para reconhecer diferentes formas de cuidado.' },
  'dia-da-industria': { title: 'Dia da Indústria', description: 'Uma ocasião para valorizar parceiros, produção, inovação e as pessoas por trás de cada entrega.' },
  'dia-do-meio-ambiente': { title: 'Dia Mundial do Meio Ambiente', description: 'Uma oportunidade para envolver pessoas em compromissos ambientais reais e mensuráveis.' },
  'dia-dos-namorados': { title: 'Dia dos Namorados', description: 'Uma data para marcas de hospitalidade, varejo e relacionamento criarem experiências a dois.' },
  'festas-juninas': { title: 'Festas Juninas', description: 'Uma temporada rica em linguagem visual, encontro e experiências internas ou abertas ao público.' },
  'dia-do-amigo': { title: 'Dia do Amigo', description: 'Uma boa deixa para reconhecer parcerias, comunidades e relações que tornam o caminho melhor.' },
  'dia-da-amizade': { title: 'Dia Internacional da Amizade', description: 'Uma observância para fortalecer pontes entre pessoas, culturas e comunidades.' },
  'dia-dos-pais': { title: 'Dia dos Pais', description: 'Uma campanha para celebrar vínculos de cuidado de forma contemporânea, diversa e afetiva.' },
  'dia-do-estudante': { title: 'Dia do Estudante', description: 'Uma oportunidade para instituições e marcas apoiarem jornadas de aprendizado e pertencimento.' },
  'dia-do-estagiario': { title: 'Dia do Estagiário', description: 'Uma chance de reconhecer quem está começando e reforçar uma cultura que abre espaço para aprender.' },
  'dia-do-cliente': { title: 'Dia do Cliente', description: 'Uma das melhores oportunidades do ano para agradecer, fidelizar e mostrar que a relação vai além da entrega.' },
  'dia-da-arvore': { title: 'Dia da Árvore', description: 'Uma data para conectar educação ambiental, voluntariado e escolhas de materiais mais responsáveis.' },
  'dia-da-secretaria': { title: 'Dia da Secretária', description: 'Um momento para reconhecer organização, cuidado e as conexões que mantêm a rotina funcionando.' },
  'dia-do-vendedor': { title: 'Dia do Vendedor', description: 'Uma ocasião para celebrar quem escuta, entende e transforma necessidade em relacionamento.' },
  'dia-das-criancas': { title: 'Dia das Crianças', description: 'Uma campanha lúdica para eventos familiares, ações sociais e experiências de marca cheias de imaginação.' },
  'dia-do-professor': { title: 'Dia do Professor', description: 'Uma data para agradecer a quem compartilha conhecimento e abre caminhos todos os dias.' },
  halloween: { title: 'Halloween', description: 'Uma ocasião visual e descontraída para campanhas internas, experiências e ativações temáticas.' },
  'empreendedorismo-feminino': { title: 'Dia do Empreendedorismo Feminino', description: 'Uma ocasião para reconhecer lideranças, negócios e redes que ampliam oportunidades para mulheres.' },
  'consciencia-negra': { title: 'Dia da Consciência Negra', description: 'Uma data de memória, reconhecimento e compromisso que exige protagonismo, contexto e ação concreta.' },
  'black-friday': { title: 'Black Friday', description: 'Uma oportunidade para surpreender clientes, creators e parceiros antes, durante ou depois da alta temporada comercial.' },
  'dia-da-pessoa-com-deficiencia': { title: 'Dia Internacional da Pessoa com Deficiência', description: 'Uma observância para ampliar participação, acessibilidade e protagonismo de pessoas com deficiência.' },
  natal: { title: 'Natal', description: 'O grande momento de agradecer o ano com uma experiência que traduza a personalidade da marca.' },
  confraternizacao: { title: 'Confraternização de fim de ano', description: 'Um marco para reunir pessoas, reconhecer entregas e fechar o ciclo com memória afetiva.' },
};
import { publicCatalogEditorialEntries } from '../../shared/catalogEditorial.js';
