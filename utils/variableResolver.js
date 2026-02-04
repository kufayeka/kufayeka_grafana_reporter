// utils/variableResolver.js
function getVariableMap(queryParams) {
  const map = {};
  for (const [key, value] of Object.entries(queryParams)) {
    if (key.startsWith('var-')) {
      const varName = key.substring(4); // Remove 'var-'
      map[varName] = value;
    }
  }
  return map;
}

function resolveVariables(sql, variableMap) {
  let resolved = sql;
  for (const [key, value] of Object.entries(variableMap)) {
    resolved = resolved.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), value);
    resolved = resolved.replace(new RegExp(`\\$${key}`, 'g'), value);
  }
  return resolved;
}

module.exports = { getVariableMap, resolveVariables };