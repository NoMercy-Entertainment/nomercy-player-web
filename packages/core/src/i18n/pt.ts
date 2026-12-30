// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Portuguese core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'pt',
 *   translations: {
 *     ...defaultTranslations,
 *     pt: ptTranslations,
 *   },
 * });
 */
export const ptTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Sem conexão com a Internet.',
  'core.network.timeout': 'O servidor demora demasiado a responder.',
  'core.network.serverError': 'O servidor está tendo problemas. Tente novamente em um momento.',
  'core.network.notFound': 'Esse conteúdo não foi encontrado.',
  'core.network.rateLimited': 'Muitas solicitações. Por favor, desacelere.',

  // Auth
  'core.auth.unauthenticated': 'Inicie sessão novamente.',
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

  'core.player.problem': 'O leitor tem um problema.',
  'core.subtitles.unavailable': 'As legendas não estão disponíveis.',
  'core.cast.stopped': 'A transmissão foi interrompida.',
  'core.cast.unavailable': 'A transmissão para outro dispositivo não está disponível.',
  'core.cast.requestFailed': 'O dispositivo recetor não consegue concluir este pedido.',
  'core.lyrics.unavailable': 'A letra da música não está disponível.',
  'core.policy.outputPickUnavailable': 'Não é possível alterar a saída de som neste dispositivo.',
  'core.policy.audioOutputBlocked': 'A alteração da saída de áudio foi bloqueada.',
  'core.policy.audioOutputPermissionDenied': 'Foi negado o acesso a esta saída de áudio.',
  'core.policy.audioOutputGone': 'Esta saída de áudio já não está disponível.',
  'core.policy.audioOutputFailed': 'Não foi possível alterar a saída de áudio.',
  'core.policy.audioOutputTimeout': 'A saída de áudio não respondeu a tempo.',
  'core.media.video': 'Este dispositivo não reproduz este vídeo.',
  'core.media.screen': 'Este ecrã não consegue mostrar este vídeo.',
  'core.media.sound': 'Este dispositivo não reproduz este som.',
  'core.media.output': 'A sua saída de som não aceita este som.',
  'core.media.decodeFailed': 'Falha na reprodução — alternando para a próxima fonte disponível.',
  'core.media.allDecodeFailed': 'Não é possível reproduzir isto aqui.',

  // DRM
  'core.drm.outputProtection': 'Seu display não atende aos requisitos de proteção para este conteúdo.',
  'core.drm.licenseFailed': 'Não foi possível obter uma licença para este conteúdo.',
  'core.drm.keySystemUnsupported': 'Este dispositivo não reproduz ficheiros protegidos.',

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

  // Motivos: dispositivo e ecrã
  'core.reason.video_codec_missing': 'Este dispositivo não consegue reproduzir vídeo {codec}.',
  'core.reason.sound_codec_missing': 'Este dispositivo não consegue reproduzir som {codec}.',
  'core.reason.container_unsupported': 'Este leitor não abre ficheiros {source}.',
  'core.reason.video_profile_unsupported': 'Este dispositivo não reproduz este tipo de {codec}.',
  'core.reason.video_chroma_unsupported': 'Este dispositivo não mostra os detalhes de cor {source}.',
  'core.reason.video_bit_depth_unsupported': 'O vídeo tem {source} bits. Este dispositivo reproduz até {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Este dispositivo não reproduz a versão HDR {source}.',
  'core.reason.video_size_unsupported': 'A imagem é grande demais para este dispositivo.',
  'core.reason.video_frame_rate_unsupported': 'O vídeo tem {source} imagens por segundo. Este dispositivo reproduz até {device}.',
  'core.reason.video_level_unsupported': 'O vídeo é pesado demais para este dispositivo.',
  'core.reason.video_bitrate_unsupported': 'O vídeo tem mais dados do que este dispositivo consegue ler.',
  'core.reason.video_interlaced_unsupported': 'Este dispositivo não reproduz vídeo entrelaçado.',
  'core.reason.screen_no_hdr': 'Este ecrã não mostra HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Este ecrã não mostra {source}.',
  'core.reason.sound_version_unsupported': 'Este dispositivo não reproduz esta versão de som {codec}.',
  'core.reason.sound_channels_unsupported': 'O som tem {source} canais. Este dispositivo reproduz até {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Este dispositivo não reproduz som de {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Este dispositivo não reproduz som de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'O seu altifalante ou recetor não aceita som {source}.',
  'core.reason.output_channels_unsupported': 'A sua saída de som aceita até {device} canais.',
  'core.reason.output_sample_rate_unsupported': 'A sua saída de som não aceita {source} Hz.',
  'core.reason.video_property_unsupported': 'Este dispositivo não reproduz este vídeo ({property}).',
  'core.reason.screen_property_unsupported': 'Este ecrã não consegue mostrar este vídeo ({property}).',
  'core.reason.sound_property_unsupported': 'Este dispositivo não reproduz este som ({property}).',
  'core.reason.output_property_unsupported': 'A sua saída de som não aceita este som ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Este leitor não reproduz {codec} neste tipo de ficheiro.',
  'core.reason.video_combination_unsupported': 'Este tamanho e esta frequência de imagem juntos são demais para este dispositivo.',
  'core.reason.sound_combination_unsupported': 'Este dispositivo não reproduz este som neste formato.',

  // Motivos: medido neste dispositivo
  'core.reason.measured_decode_error': 'Esta versão parou neste dispositivo.',
  'core.reason.measured_black_picture': 'Esta versão não mostrou imagem neste dispositivo.',
  'core.reason.measured_no_sound': 'Esta versão não teve som neste dispositivo.',

  // Motivos: agora
  'core.reason.device_hot': 'O dispositivo está quente demais para esta qualidade.',
  'core.reason.device_busy': 'O dispositivo está ocupado demais para esta qualidade.',
  'core.reason.power_saving': 'A poupança de energia está ativada.',
  'core.reason.low_memory': 'O dispositivo tem pouca memória.',
  'core.reason.decoders_in_use': 'Outra aplicação está a reproduzir um vídeo.',
  'core.reason.screen_hdcp_missing': 'O cabo ou o ecrã não permitem vídeo protegido.',
  'core.reason.turned_off_by_user': 'Esta opção está desativada nas definições.',
  'core.reason.output_in_use': 'Outra aplicação está a usar a saída de som.',
  'core.reason.line_too_slow': 'A sua ligação é lenta demais para esta versão.',

  // Motivos: o que já funciona
  'core.reason.system_says_smooth': 'Reproduz bem.',
  'core.reason.system_says_yes': 'Pode ser aberto.',
  'core.reason.system_says_rough': 'Reproduz, mas pode ter falhas.',
  'core.reason.no_decoder_chip': 'Reproduz sem chip de vídeo, por isso pode ter falhas.',
  'core.reason.measured_smooth': 'Já reproduziu bem antes neste dispositivo.',
  'core.reason.measured_dropped_frames': 'Já teve falhas antes neste dispositivo.',
  'core.reason.screen_shows_range': 'O ecrã mostra como ele é.',
  'core.reason.screen_shows_base_range': 'O ecrã mostra este vídeo HDR sem os dados extra.',
  'core.reason.screen_range_mapped': 'O HDR é mostrado como cor normal.',
  'core.reason.output_plays': 'O som toca.',
  'core.reason.output_passthrough': 'O som segue para o seu recetor sem alterações.',
  'core.reason.output_bit_perfect': 'O som não é alterado de forma alguma.',
  'core.reason.output_resampled': 'O som é convertido para outra frequência de amostragem.',
  'core.reason.output_downmixed': 'O surround é reproduzido com menos canais.',
  'core.reason.line_fits': 'A sua ligação é rápida o suficiente.',

  // Motivos: desconhecido
  'core.reason.system_no_answer': 'O dispositivo não respondeu. Estamos a tentar.',
  'core.reason.system_unreliable': 'A resposta do dispositivo não é fiável. Estamos a tentar.',
  'core.reason.source_value_missing': 'Falta uma informação sobre este ficheiro. Estamos a tentar.',
  'core.reason.line_not_measured': 'A ligação ainda não foi medida.',

  // Motivos: servidor e ficheiro
  'core.reason.network_unreachable': 'Não é possível aceder ao servidor.',
  'core.reason.source_missing': 'Este ficheiro não está no servidor neste momento.',
  'core.reason.source_corrupt': 'Este ficheiro está danificado.',
  'core.reason.source_protected': 'Este ficheiro está protegido contra cópia.',
  'core.reason.access_denied': 'Não tem acesso a isto.',
  'core.reason.server_error': 'O servidor tem um problema.',
  'core.reason.server_busy': 'O servidor está ocupado com outros espectadores.',
  'core.reason.server_cannot_make': 'Este servidor não consegue gerar outra versão.',
  'core.reason.offer_stale': 'O ficheiro mudou.',
  'core.reason.stopped_by_user': 'Parado.',
  'core.reason.engine_failed': 'O leitor não inicia.',
  'core.reason.unexplained_error': 'Não é possível reproduzir isto aqui.',
  'core.reason.nothing_left': 'Nenhuma versão disto reproduz aqui: {reason}.',
};

export default ptTranslations;
