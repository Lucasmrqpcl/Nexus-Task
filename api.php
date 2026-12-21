<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Local development only. Replace this with authentication before public deployment.
if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    echo json_encode(['error' => 'Local access only']);
    exit;
}

function respond(int $code, array $body): never {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function db(): PDO {
    $host = getenv('NEXUS_DB_HOST') ?: '127.0.0.1';
    $port = getenv('NEXUS_DB_PORT') ?: '3307';
    $name = getenv('NEXUS_DB_NAME') ?: 'nexus_academic';
    $user = getenv('NEXUS_DB_USER') ?: 'nexus_app';
    $pass = getenv('NEXUS_DB_PASSWORD') ?: '';
    return new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}
function dateValue(mixed $value): ?string {
    if ($value === '' || $value === null) return null;
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) respond(422, ['error' => 'Invalid date']);
    [$year, $month, $day] = array_map('intval', explode('-', $value));
    if (!checkdate($month, $day, $year)) respond(422, ['error' => 'Invalid date']);
    return $value;
}
function stringValue(mixed $value, int $max = 200, bool $required = false): string {
    if (!is_string($value)) respond(422, ['error' => 'Invalid text']);
    $value = trim($value);
    if (($required && $value === '') || mb_strlen($value) > $max) respond(422, ['error' => 'Text length out of range']);
    return $value;
}
function validItems(mixed $items): array {
    if (!is_array($items) || count($items) > 2000) respond(422, ['error' => 'Invalid collection']);
    foreach ($items as $item) {
        if (!is_array($item)) respond(422, ['error' => 'Invalid item']);
        stringValue($item['id'] ?? null, 80, true);
        stringValue($item['title'] ?? null, 200, true);
    }
    return $items;
}
function optionalProject(mixed $value, array $projectIds): ?string {
    if ($value === '' || $value === null) return null;
    $id = stringValue($value, 80, true);
    if (!isset($projectIds[$id])) respond(422, ['error' => 'Project not found']);
    return $id;
}
function rows(PDO $pdo, string $query): array { return $pdo->query($query)->fetchAll(); }
function getState(PDO $pdo): array {
    $projects = array_map(fn($r) => [
        'id'=>$r['id'],'title'=>$r['title'],'area'=>$r['area'],'goal'=>$r['goal'] ?? '',
        'researchQuestion'=>$r['research_question'] ?? '', 'methodology'=>$r['methodology'] ?? '',
        'references'=>$r['references_text'] ?? ''
    ], rows($pdo, 'SELECT * FROM projects ORDER BY created_at, id'));
    $tasks = array_map(fn($r) => [
        'id'=>$r['id'],'title'=>$r['title'],'area'=>$r['area'],'priority'=>$r['priority'],
        'status'=>$r['status'],'date'=>$r['due_date'] ?? '', 'projectId'=>$r['project_id'] ?? '',
        'notes'=>$r['notes'] ?? ''
    ], rows($pdo, 'SELECT * FROM tasks ORDER BY id'));
    $lessons = array_map(fn($r) => [
        'id'=>$r['id'],'title'=>$r['title'],'group'=>$r['class_group'],'date'=>$r['lesson_date'] ?? '',
        'projectId'=>$r['project_id'] ?? '', 'objective'=>$r['objective'] ?? '',
        'materials'=>$r['materials'] ?? '', 'notes'=>$r['notes'] ?? '',
        'attendees'=>$r['attendees'] === null ? '' : (string)$r['attendees'],
        'feedback'=>$r['feedback'] ?? '', 'done'=>(bool)$r['done']
    ], rows($pdo, 'SELECT * FROM lessons ORDER BY id'));
    $evidence = array_map(fn($r) => [
        'id'=>$r['id'],'title'=>$r['title'],'date'=>$r['event_date'] ?? '',
        'projectId'=>$r['project_id'] ?? '', 'detail'=>$r['detail'] ?? '',
        'sourceUrl'=>$r['source_url'] ?? ''
    ], rows($pdo, 'SELECT * FROM evidence ORDER BY id'));
    return ['version'=>1,'revision'=>(int)$pdo->query('SELECT revision FROM workspace WHERE id=1')->fetchColumn(),
        'projects'=>$projects,'tasks'=>$tasks,'lessons'=>$lessons,'evidence'=>$evidence];
}

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if ($method === 'GET') respond(200, getState($pdo));
    if ($method !== 'PUT') { header('Allow: GET, PUT'); respond(405, ['error' => 'Method not allowed']); }
    $body = file_get_contents('php://input');
    if ($body === false || strlen($body) > 4_000_000) respond(413, ['error' => 'Payload too large']);
    $input = json_decode($body, true);
    if (!is_array($input) || ($input['version'] ?? null) !== 1 || !is_int($input['revision'] ?? null)) respond(422, ['error' => 'Invalid state']);
    $projects=validItems($input['projects'] ?? null);
    $tasks=validItems($input['tasks'] ?? null);
    $lessons=validItems($input['lessons'] ?? null);
    $evidence=validItems($input['evidence'] ?? null);
    $projectIds=[];
    foreach ($projects as $project) $projectIds[$project['id']]=true;
    $pdo->beginTransaction();
    $revision=(int)$pdo->query('SELECT revision FROM workspace WHERE id=1 FOR UPDATE')->fetchColumn();
    if ($revision !== $input['revision']) { $pdo->rollBack(); respond(409, ['error'=>'Revision conflict','revision'=>$revision]); }
    foreach (['tasks','lessons','evidence','projects'] as $table) $pdo->exec("DELETE FROM $table");
    $insertProject=$pdo->prepare('INSERT INTO projects (id,title,area,goal,research_question,methodology,references_text) VALUES (?,?,?,?,?,?,?)');
    foreach ($projects as $p) $insertProject->execute([
        stringValue($p['id'],80,true),stringValue($p['title'],200,true),
        stringValue($p['area'] ?? '',100),stringValue($p['goal'] ?? '',10000),
        stringValue($p['researchQuestion'] ?? '',10000),stringValue($p['methodology'] ?? '',10000),
        stringValue($p['references'] ?? '',10000)
    ]);
    $insertTask=$pdo->prepare('INSERT INTO tasks (id,title,area,priority,status,due_date,project_id,notes) VALUES (?,?,?,?,?,?,?,?)');
    foreach ($tasks as $t) {
        if (!in_array($t['area'] ?? null,['routine','teaching','project','application'],true)
            || !in_array($t['priority'] ?? null,['low','medium','high'],true)
            || !in_array($t['status'] ?? null,['todo','doing','done'],true)) respond(422,['error'=>'Invalid task values']);
        $insertTask->execute([stringValue($t['id'],80,true),stringValue($t['title'],200,true),$t['area'],$t['priority'],$t['status'],
            dateValue($t['date'] ?? null),optionalProject($t['projectId'] ?? null,$projectIds),stringValue($t['notes'] ?? '',10000)]);
    }
    $insertLesson=$pdo->prepare('INSERT INTO lessons (id,title,class_group,lesson_date,project_id,objective,materials,notes,attendees,feedback,done) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    foreach ($lessons as $l) {
        $attendees=$l['attendees'] ?? '';
        if ($attendees !== '' && (!ctype_digit((string)$attendees) || (int)$attendees > 100000)) respond(422,['error'=>'Invalid attendance']);
        $insertLesson->execute([stringValue($l['id'],80,true),stringValue($l['title'],200,true),stringValue($l['group'] ?? '',150),
            dateValue($l['date'] ?? null),optionalProject($l['projectId'] ?? null,$projectIds),
            stringValue($l['objective'] ?? '',10000),stringValue($l['materials'] ?? '',10000),stringValue($l['notes'] ?? '',10000),
            $attendees === '' ? null : (int)$attendees,stringValue($l['feedback'] ?? '',10000),!empty($l['done']) ? 1 : 0]);
    }
    $insertEvidence=$pdo->prepare('INSERT INTO evidence (id,title,event_date,project_id,detail,source_url) VALUES (?,?,?,?,?,?)');
    foreach ($evidence as $e) {
        $url=stringValue($e['sourceUrl'] ?? '',1000);
        if ($url !== '' && (!filter_var($url,FILTER_VALIDATE_URL) || !in_array(parse_url($url,PHP_URL_SCHEME),['https','http'],true))) respond(422,['error'=>'Invalid source URL']);
        $insertEvidence->execute([stringValue($e['id'],80,true),stringValue($e['title'],200,true),dateValue($e['date'] ?? null),
            optionalProject($e['projectId'] ?? null,$projectIds),stringValue($e['detail'] ?? '',10000),$url]);
    }
    $pdo->exec('UPDATE workspace SET revision = revision + 1 WHERE id=1');
    $pdo->commit();
    respond(200, getState($pdo));
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Nexus API error: ' . $error->getMessage());
    respond(500, ['error'=>'Server error']);
}
