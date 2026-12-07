export const DATA_SOURCE_URL = "https://raw.githubusercontent.com/unknowlei/nanobanana-website/main/public/data.json";
export const LOCAL_FALLBACK_URL = "/data.json";

export const INITIAL_TAGS = ["示例标签"];
export const INITIAL_SECTIONS = [{ id: 'demo', title: '默认分区', isCollapsed: false, prompts: [] }];
export const INITIAL_NOTES = "欢迎来到大香蕉提示词收纳盒！\n在这里记录你的灵感。";

export const normalizePromptData = (sections = []) => {
  const cleanPrompt = (prompt) => ({
    ...prompt,
    tags: Array.isArray(prompt.tags) ? prompt.tags : [],
    images: (Array.isArray(prompt.images) ? prompt.images : (prompt.image ? [prompt.image] : [])).filter(
      (url) => typeof url === 'string' && url.length < 5000
    ),
  });

  const hasSfwRealSection = sections.some((section) => section.id === 'sfw-real' || section.title === 'SFW真人');

  return sections.flatMap((section) => {
    const cleanSection = {
      ...section,
      isCollapsed: (section.isRestricted || section.defaultCollapsed) ? true : section.isCollapsed,
      prompts: (section.prompts || []).map(cleanPrompt),
    };

    if (section.title !== 'SFW' || hasSfwRealSection) {
      return [cleanSection];
    }

    const realPrompts = cleanSection.prompts.filter((prompt) => prompt.tags.includes('真人'));
    const animePrompts = cleanSection.prompts.filter((prompt) => !prompt.tags.includes('真人'));
    return [
      { ...cleanSection, title: 'SFW动漫', prompts: animePrompts },
      { ...cleanSection, id: 'sfw-real', title: 'SFW真人', prompts: realPrompts },
    ];
  });
};

export const checkIsNewItem = (id, lastVisit) => {
  if (!id || typeof id !== 'string') return false;
  let timestamp = null;
  if (/^\d{13}$/.test(id)) {
    timestamp = parseInt(id, 10);
  } else if (id.startsWith('imported-')) {
    const part = id.split('-')[1];
    if (/^\d{13}$/.test(part)) timestamp = parseInt(part, 10);
  } else if (id.startsWith('u-')) {
    const part = id.split('-')[1];
    if (/^\d{13}$/.test(part)) timestamp = parseInt(part, 10);
  }
  return Boolean(timestamp && timestamp > lastVisit);
};

export const copyTextToClipboard = async (text) => {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch (e) {
    return false;
  }
};
