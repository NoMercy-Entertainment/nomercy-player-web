// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Portuguese (Brazil) core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'pt-BR',
 *   translations: {
 *     ...defaultTranslations,
 *     pt-BR: ptBrTranslations,
 *   },
 * });
 */
export const ptBrTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Sem conexão com a Internet.',
  'core.network.timeout': 'O servidor demora demais para responder.',
  'core.network.serverError': 'O servidor está tendo problemas. Tente novamente em um momento.',
  'core.network.notFound': 'Esse conteúdo não foi encontrado.',
  'core.network.rateLimited': 'Muitas solicitações. Por favor, desacelere.',

  // Auth
  'core.auth.unauthenticated': 'Entre novamente.',
  'core.auth.forbidden': 'Sua conta não tem acesso a este conteúdo.',
  'core.auth.refreshFailed': 'Não foi possível atualizar sua sessão. Faça login novamente.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Toque ou clique em qualquer lugar para iniciar a reprodução.',
  'core.policy.userGestureRequired': 'Toque para ativar o áudio.',
  'core.policy.pipDenied': 'Imagem em imagem não é permitida neste contexto.',
  'core.policy.fullscreenDenied': 'Tela inteira não é permitida neste contexto.',
  'core.policy.wakeLockDenied': 'A tela pode escurecer durante a reprodução.',

  // Media
  'core.media.unsupported': 'Este dispositivo não reproduz este formato.',

  'core.player.problem': 'O reprodutor está com um problema.',
  'core.subtitles.unavailable': 'As legendas não estão disponíveis.',
  'core.cast.stopped': 'A transmissão foi interrompida.',
  'core.cast.unavailable': 'A transmissão para outro dispositivo não está disponível.',
  'core.cast.requestFailed': 'O dispositivo receptor não consegue concluir esta solicitação.',
  'core.lyrics.unavailable': 'A letra da música não está disponível.',
  'core.policy.outputPickUnavailable': 'Não é possível alterar a saída de som neste dispositivo.',
  'core.policy.audioOutputBlocked': 'A troca da saída de áudio foi bloqueada.',
  'core.policy.audioOutputPermissionDenied': 'A permissão para usar esta saída de áudio foi negada.',
  'core.policy.audioOutputGone': 'Esta saída de áudio não está mais disponível.',
  'core.policy.audioOutputFailed': 'Não foi possível trocar a saída de áudio.',
  'core.policy.audioOutputTimeout': 'A saída de áudio não respondeu a tempo.',
  'core.media.video': 'Este dispositivo não reproduz este vídeo.',
  'core.media.screen': 'Esta tela não consegue mostrar este vídeo.',
  'core.media.sound': 'Este dispositivo não reproduz este áudio.',
  'core.media.output': 'Sua saída de áudio não aceita este áudio.',
  'core.media.decodeFailed': 'Falha na reprodução — alternando para a próxima fonte disponível.',
  'core.media.allDecodeFailed': 'Não é possível reproduzir isto aqui.',

  // DRM
  'core.drm.outputProtection': 'Seu display não atende aos requisitos de proteção para este conteúdo.',
  'core.drm.licenseFailed': 'Não foi possível obter uma licença para este conteúdo.',
  'core.drm.keySystemUnsupported': 'Este dispositivo não reproduz arquivos protegidos.',

  // State / dev
  'core.state.queueEmpty': 'Não há nada na fila.',
  'core.state.notReady': 'O player ainda não está pronto.',

  // A11y announcements
  'core.a11y.playing': 'Reproduzindo {title}',
  'core.a11y.paused': 'Pausado',
  'core.a11y.stopped': 'Parado',
  'core.a11y.seeking': 'Buscando {time}',
  'core.a11y.trackChange': 'Agora reproduzindo {title}',
  'core.a11y.error': 'Ocorreu um erro durante a reprodução',
  'core.a11y.muted': 'Silenciado',
  'core.a11y.unmuted': 'Som ativado',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Reprodução pausada — outra aba agora está reproduzindo.',
  'plugin.media-session.unsupported': 'Os controles de mídia do SO não estão disponíveis neste navegador.',

  // Motivos: dispositivo e tela
  'core.reason.video_codec_missing': 'Este dispositivo não consegue reproduzir vídeo {codec}.',
  'core.reason.sound_codec_missing': 'Este dispositivo não consegue reproduzir áudio {codec}.',
  'core.reason.container_unsupported': 'Este player não abre arquivos {source}.',
  'core.reason.video_profile_unsupported': 'Este dispositivo não reproduz este tipo de {codec}.',
  'core.reason.video_chroma_unsupported': 'Este dispositivo não mostra os detalhes de cor {source}.',
  'core.reason.video_bit_depth_unsupported': 'O vídeo tem {source} bits. Este dispositivo reproduz até {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Este dispositivo não reproduz a versão HDR {source}.',
  'core.reason.video_size_unsupported': 'A imagem é grande demais para este dispositivo.',
  'core.reason.video_frame_rate_unsupported': 'O vídeo tem {source} quadros por segundo. Este dispositivo reproduz até {device}.',
  'core.reason.video_level_unsupported': 'O vídeo é pesado demais para este dispositivo.',
  'core.reason.video_bitrate_unsupported': 'O vídeo tem mais dados do que este dispositivo consegue ler.',
  'core.reason.video_interlaced_unsupported': 'Este dispositivo não reproduz vídeo entrelaçado.',
  'core.reason.screen_no_hdr': 'Esta tela não mostra HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Esta tela não mostra {source}.',
  'core.reason.sound_version_unsupported': 'Este dispositivo não reproduz esta versão de áudio {codec}.',
  'core.reason.sound_channels_unsupported': 'O áudio tem {source} canais. Este dispositivo reproduz até {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Este dispositivo não reproduz áudio de {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Este dispositivo não reproduz áudio de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'Seu alto-falante ou receptor não aceita áudio {source}.',
  'core.reason.output_channels_unsupported': 'Sua saída de áudio aceita até {device} canais.',
  'core.reason.output_sample_rate_unsupported': 'Sua saída de áudio não aceita {source} Hz.',
  'core.reason.video_property_unsupported': 'Este dispositivo não reproduz este vídeo ({property}).',
  'core.reason.screen_property_unsupported': 'Esta tela não consegue mostrar este vídeo ({property}).',
  'core.reason.sound_property_unsupported': 'Este dispositivo não reproduz este áudio ({property}).',
  'core.reason.output_property_unsupported': 'Sua saída de áudio não aceita este áudio ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Este player não reproduz {codec} neste tipo de arquivo.',
  'core.reason.video_combination_unsupported': 'Este tamanho e esta taxa de quadros juntos são demais para este dispositivo.',
  'core.reason.sound_combination_unsupported': 'Este dispositivo não reproduz este áudio nesse formato.',

  // Motivos: medido neste dispositivo
  'core.reason.measured_decode_error': 'Esta versão parou neste dispositivo.',
  'core.reason.measured_black_picture': 'Esta versão não mostrou imagem neste dispositivo.',
  'core.reason.measured_no_sound': 'Esta versão não teve som neste dispositivo.',

  // Motivos: agora
  'core.reason.device_hot': 'O dispositivo está quente demais para esta qualidade.',
  'core.reason.device_busy': 'O dispositivo está ocupado demais para esta qualidade.',
  'core.reason.power_saving': 'A economia de energia está ligada.',
  'core.reason.low_memory': 'O dispositivo está com pouca memória.',
  'core.reason.decoders_in_use': 'Outro aplicativo está reproduzindo um vídeo.',
  'core.reason.screen_hdcp_missing': 'O cabo ou a tela não permitem vídeo protegido.',
  'core.reason.turned_off_by_user': 'Esta opção está desativada nas configurações.',
  'core.reason.output_in_use': 'Outro app está usando a saída de áudio.',
  'core.reason.line_too_slow': 'Sua conexão é lenta demais para esta versão.',

  // Motivos: o que já funciona
  'core.reason.system_says_smooth': 'Reproduz bem.',
  'core.reason.system_says_yes': 'Pode ser aberto.',
  'core.reason.system_says_rough': 'Reproduz, mas pode travar.',
  'core.reason.no_decoder_chip': 'Reproduz sem chip de vídeo, então pode travar.',
  'core.reason.measured_smooth': 'Já reproduziu bem antes neste dispositivo.',
  'core.reason.measured_dropped_frames': 'Já travou antes neste dispositivo.',
  'core.reason.screen_shows_range': 'A tela mostra como ele é.',
  'core.reason.screen_shows_base_range': 'A tela mostra este vídeo HDR sem os dados extras.',
  'core.reason.screen_range_mapped': 'HDR é mostrado como cor normal.',
  'core.reason.output_plays': 'O áudio toca.',
  'core.reason.output_passthrough': 'O áudio vai para o seu receptor sem alterações.',
  'core.reason.output_bit_perfect': 'O áudio não é alterado de forma alguma.',
  'core.reason.output_resampled': 'O áudio é convertido para outra taxa de amostragem.',
  'core.reason.output_downmixed': 'O surround é reproduzido com menos canais.',
  'core.reason.line_fits': 'Sua conexão é rápida o suficiente.',

  // Motivos: desconhecido
  'core.reason.system_no_answer': 'O dispositivo não respondeu. Estamos tentando.',
  'core.reason.system_unreliable': 'A resposta do dispositivo não é confiável. Estamos tentando.',
  'core.reason.source_value_missing': 'Falta uma informação sobre este arquivo. Estamos tentando.',
  'core.reason.line_not_measured': 'A conexão ainda não foi medida.',

  // Motivos: servidor e arquivo
  'core.reason.network_unreachable': 'Não é possível acessar o servidor.',
  'core.reason.source_missing': 'Este arquivo não está no servidor agora.',
  'core.reason.source_corrupt': 'Este arquivo está danificado.',
  'core.reason.source_protected': 'Este arquivo é protegido contra cópia.',
  'core.reason.access_denied': 'Você não tem acesso a isto.',
  'core.reason.server_error': 'O servidor está com um problema.',
  'core.reason.server_busy': 'O servidor está ocupado com outros espectadores.',
  'core.reason.server_cannot_make': 'Este servidor não consegue gerar outra versão.',
  'core.reason.offer_stale': 'O arquivo mudou.',
  'core.reason.stopped_by_user': 'Parado.',
  'core.reason.engine_failed': 'O reprodutor não inicia.',
  'core.reason.unexplained_error': 'Não é possível reproduzir isto aqui.',
  'core.reason.nothing_left': 'Nenhuma versão disto reproduz aqui: {reason}.',
};

export default ptBrTranslations;
