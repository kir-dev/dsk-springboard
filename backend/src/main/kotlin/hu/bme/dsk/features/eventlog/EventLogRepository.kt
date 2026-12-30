package hu.bme.dsk.features.eventlog

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import java.util.UUID

interface EventLogRepository : JpaRepository<EventLogEntity, UUID>, JpaSpecificationExecutor<EventLogEntity>
