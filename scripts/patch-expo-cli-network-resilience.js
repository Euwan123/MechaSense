const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function cliRoots() {
  const roots = [
    path.join(ROOT, 'node_modules', 'expo', 'node_modules', '@expo', 'cli'),
    path.join(ROOT, 'node_modules', '@expo', 'cli'),
  ];
  return roots.filter((p) => fs.existsSync(path.join(p, 'package.json')));
}

function patchBundledNativeModules(full) {
  let s = fs.readFileSync(full, 'utf8');
  const emptyCatch = `        } catch (error) {
        }`;
  const needleThrow = `        } catch (error) {
            if (error instanceof _errors.CommandError && (error.code === 'OFFLINE' || error.code === 'API')) {
                _log.warn((0, _chalk().default)\`Unable to reach well-known versions endpoint. Using local dependency map {bold expo/bundledNativeModules.json} for version validation\`);
            } else {
                throw error;
            }
        }`;
  const needleWarnElse = `        } catch (error) {
            if (error instanceof _errors.CommandError && (error.code === 'OFFLINE' || error.code === 'API')) {
                _log.warn((0, _chalk().default)\`Unable to reach well-known versions endpoint. Using local dependency map {bold expo/bundledNativeModules.json} for version validation\`);
            } else {
                _log.warn((0, _chalk().default)\`Unable to reach well-known versions endpoint (\${String(error && error.message || error)}). Using local dependency map {bold expo/bundledNativeModules.json} for version validation\`);
            }
        }`;
  if (s.includes(needleThrow)) {
    fs.writeFileSync(full, s.replace(needleThrow, emptyCatch), 'utf8');
    return true;
  }
  if (s.includes(needleWarnElse)) {
    fs.writeFileSync(full, s.replace(needleWarnElse, emptyCatch), 'utf8');
    return true;
  }
  return false;
}

function patchGetVersionedPackages(full) {
  let s = fs.readFileSync(full, 'utf8');
  let changed = false;
  const remoteCatchThrow = `    } catch (error) {
        if (error instanceof _errors.CommandError && error.code === 'OFFLINE') {
            return getRemoteVersionsForSdkAsync({
                sdkVersion,
                skipCache
            });
        }
        throw error;
    }
}
async function getVersionedPackagesAsync(projectRoot, { packages, sdkVersion, pkg }) {`;
  const remoteCatchReturn = `    } catch (error) {
        if (error instanceof _errors.CommandError && error.code === 'OFFLINE') {
            return getRemoteVersionsForSdkAsync({
                sdkVersion,
                skipCache
            });
        }
        return {};
    }
}
async function getVersionedPackagesAsync(projectRoot, { packages, sdkVersion, pkg }) {`;
  if (s.includes(remoteCatchThrow)) {
    s = s.replace(remoteCatchThrow, remoteCatchReturn);
    changed = true;
  }
  const offlineNeedle = `    if (_env.env.EXPO_OFFLINE) {
        _log.Log.warn('Dependency validation is unreliable in offline-mode');
        return {};
    }`;
  const offlineRepl = `    if (_env.env.EXPO_OFFLINE) {
        return {};
    }`;
  if (s.includes(offlineNeedle)) {
    s = s.replace(offlineNeedle, offlineRepl);
    changed = true;
  }
  const metaNeedle = `        _log.Log.warn(\`Unable to fetch remote SDK version metadata (\${error.message}). Using bundled native module map only.\`);
        return {};`;
  if (s.includes(metaNeedle)) {
    s = s.replace(metaNeedle, '        return {};');
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(full, s, 'utf8');
  }
  return changed;
}

let patchedAny = false;
for (const cliRoot of cliRoots()) {
  const bundled = path.join(
    cliRoot,
    'build',
    'src',
    'start',
    'doctor',
    'dependencies',
    'bundledNativeModules.js'
  );
  const versioned = path.join(
    cliRoot,
    'build',
    'src',
    'start',
    'doctor',
    'dependencies',
    'getVersionedPackages.js'
  );
  if (fs.existsSync(bundled) && patchBundledNativeModules(bundled)) {
    console.log('[mechasense] Patched', path.relative(ROOT, bundled));
    patchedAny = true;
  }
  if (fs.existsSync(versioned) && patchGetVersionedPackages(versioned)) {
    console.log('[mechasense] Patched', path.relative(ROOT, versioned));
    patchedAny = true;
  }
}

if (!patchedAny) {
  console.log(
    '[mechasense] Expo CLI network-resilience patch: nothing to do (already applied or @expo/cli not found).'
  );
}
